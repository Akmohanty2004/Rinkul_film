import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../config/env.js';
import { WatchPass } from '../models/WatchPass.js';

const SAFE_SEGMENT_RE = /^[a-zA-Z0-9_-]+\.(ts|m4s|mp4)$/;
const SAFE_QUALITY_RE = /^(360p|480p|720p|1080p)$/;

export function createR2Client(config = env) {
  if (
    config.streamProvider !== 'cloudflare_r2' ||
    !config.cloudflareAccountId ||
    !config.r2AccessKeyId ||
    !config.r2SecretAccessKey
  ) {
    return null;
  }

  return new S3Client({
    region: 'auto',
    endpoint: `https://${config.cloudflareAccountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.r2AccessKeyId,
      secretAccessKey: config.r2SecretAccessKey,
    },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });
}

const r2Client = createR2Client(env);

function assertR2Configured() {
  if (env.streamProvider !== 'cloudflare_r2') return;
  if (!r2Client || !env.r2BucketName) {
    const err = new Error(
      'Cloudflare R2 streaming is enabled but CLOUDFLARE_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, or R2_BUCKET_NAME is missing.'
    );
    err.statusCode = 503;
    throw err;
  }
}

export function getPrivateMovieDir(slug) {
  const safeSlug = path.basename(slug);
  const customDir = path.join(env.serverDir, 'storage', 'private', safeSlug);
  if (fsSync.existsSync(path.join(customDir, 'master.m3u8'))) {
    return customDir;
  }
  return path.join(env.serverDir, 'assets', 'sample-hls', safeSlug);
}

export function getRemainingWatchSeconds(pass) {
  if (!pass?.watchWindowExpiresAt) return env.watchWindowHours * 3600;
  return Math.max(
    300,
    Math.min(43200, Math.ceil((pass.watchWindowExpiresAt.getTime() - Date.now()) / 1000))
  );
}

export function signStreamResourceToken({
  userId,
  passId,
  sessionId,
  scope,
  resource = '',
  expiresInSeconds = 14400,
}) {
  const safeTtl = Math.max(300, Math.min(43200, Math.floor(expiresInSeconds)));
  return jwt.sign(
    {
      uid: String(userId),
      pid: String(passId),
      sid: sessionId,
      scope,
      res: resource,
    },
    env.streamSigningSecret,
    { expiresIn: safeTtl }
  );
}

export async function authorizeStreamToken(token, passId, allowedScopes, expectedResource = null) {
  if (!token) {
    return { ok: false, status: 401, message: 'Missing stream token' };
  }

  let payload;
  try {
    payload = jwt.verify(token, env.streamSigningSecret);
  } catch {
    return { ok: false, status: 401, message: 'Stream token expired or invalid' };
  }

  if (String(payload.pid) !== String(passId)) {
    return { ok: false, status: 403, message: 'Pass mismatch' };
  }

  if (!allowedScopes.includes(payload.scope)) {
    return { ok: false, status: 403, message: 'Invalid token scope' };
  }

  if (expectedResource && payload.res !== expectedResource) {
    return { ok: false, status: 403, message: 'Resource token mismatch' };
  }

  const pass = await WatchPass.findById(passId);
  if (!pass || String(pass.userId) !== String(payload.uid)) {
    return { ok: false, status: 403, message: 'Unauthorized pass access' };
  }

  if (pass.status !== 'IN_PROGRESS') {
    return { ok: false, status: 403, message: 'Watch pass is no longer active' };
  }

  if (pass.watchWindowExpiresAt && pass.watchWindowExpiresAt <= new Date()) {
    pass.status = 'CONSUMED';
    pass.consumedAt = new Date();
    pass.activeSessionId = null;
    await pass.save();
    return { ok: false, status: 403, message: 'Single-watch window expired' };
  }

  if (!pass.activeSessionId || pass.activeSessionId !== payload.sid) {
    return { ok: false, status: 409, message: 'Active session replaced by another device' };
  }

  return { ok: true, pass, sessionId: payload.sid, userId: payload.uid };
}

async function readPrivateText(slug, relativeFilePath) {
  assertR2Configured();
  if (r2Client && env.r2BucketName) {
    const key = `movies/${slug}/${relativeFilePath}`;
    const res = await r2Client.send(
      new GetObjectCommand({ Bucket: env.r2BucketName, Key: key })
    );
    return await res.Body.transformToString();
  }
  const abs = path.join(getPrivateMovieDir(slug), relativeFilePath);
  return await fs.readFile(abs, 'utf8');
}

export async function buildRewrittenMasterPlaylist({ pass, movie, sessionId }) {
  if (env.streamProvider === 'bunny' && env.bunnyCdnHost && env.bunnyTokenAuthKey && env.bunnyVideoGuid) {
    const expires = Math.floor(Date.now() / 1000) + 120;
    const tokenPath = `/${env.bunnyVideoGuid}/`;
    const hashBase = `${env.bunnyTokenAuthKey}${tokenPath}${expires}`;
    const digest = crypto
      .createHash('sha256')
      .update(hashBase)
      .digest('base64')
      .replace(/\n/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
    const bunnyUrl = `https://${env.bunnyCdnHost}${tokenPath}playlist.m3u8?token=${digest}&expires=${expires}&token_path=${encodeURIComponent(tokenPath)}`;
    return { redirectUrl: bunnyUrl };
  }

  const rawMaster = await readPrivateText(movie.privateStreamSlug, 'master.m3u8');
  const lines = rawMaster.split(/\r?\n/);
  const ttlSeconds = getRemainingWatchSeconds(pass);

  const rewritten = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return line;
    const parts = trimmed.split('/');
    const quality = parts[0];
    if (!SAFE_QUALITY_RE.test(quality)) return line;
    const variantToken = signStreamResourceToken({
      userId: pass.userId,
      passId: pass._id,
      sessionId,
      scope: 'variant',
      resource: quality,
      expiresInSeconds: ttlSeconds,
    });
    return `/api/stream/${pass._id}/variant/${quality}/index.m3u8?token=${encodeURIComponent(variantToken)}`;
  });

  return { manifest: rewritten.join('\n') };
}

export async function buildRewrittenVariantPlaylist({ pass, movie, sessionId, quality }) {
  if (!SAFE_QUALITY_RE.test(quality)) {
    throw new Error('Invalid quality profile');
  }

  const rawPlaylist = await readPrivateText(movie.privateStreamSlug, `${quality}/index.m3u8`);
  const lines = rawPlaylist.split(/\r?\n/);
  const ttlSeconds = getRemainingWatchSeconds(pass);
  const keyToken = signStreamResourceToken({
    userId: pass.userId,
    passId: pass._id,
    sessionId,
    scope: 'key',
    resource: 'enc.key',
    expiresInSeconds: ttlSeconds,
  });

  const rewrittenLines = await Promise.all(
    lines.map(async (line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('#EXT-X-KEY:')) {
        const keyUrl = `/api/stream/${pass._id}/key?token=${encodeURIComponent(keyToken)}`;
        return trimmed.replace(/URI="[^"]+"/, `URI="${keyUrl}"`);
      }
      if (!trimmed || trimmed.startsWith('#')) {
        return line;
      }

      const fileName = path.basename(trimmed);
      if (!SAFE_SEGMENT_RE.test(fileName)) {
        return line;
      }

      if (r2Client && env.r2BucketName) {
        const cmd = new GetObjectCommand({
          Bucket: env.r2BucketName,
          Key: `movies/${movie.privateStreamSlug}/${quality}/${fileName}`,
        });
        return await getSignedUrl(r2Client, cmd, { expiresIn: Math.min(21600, ttlSeconds) });
      }

      const segToken = signStreamResourceToken({
        userId: pass.userId,
        passId: pass._id,
        sessionId,
        scope: 'segment',
        resource: `${quality}/${fileName}`,
        expiresInSeconds: ttlSeconds,
      });
      return `/api/stream/${pass._id}/segment/${quality}/${fileName}?token=${encodeURIComponent(segToken)}`;
    })
  );

  return rewrittenLines.join('\n');
}

export async function readAesKeyBytes(slug) {
  assertR2Configured();
  if (r2Client && env.r2BucketName) {
    const res = await r2Client.send(
      new GetObjectCommand({
        Bucket: env.r2BucketName,
        Key: `movies/${slug}/enc.key`,
      })
    );
    const arr = await res.Body.transformToByteArray();
    return Buffer.from(arr);
  }
  return await fs.readFile(path.join(getPrivateMovieDir(slug), 'enc.key'));
}

export function resolveLocalSegmentStream(slug, quality, fileName) {
  if (!SAFE_QUALITY_RE.test(quality) || !SAFE_SEGMENT_RE.test(fileName)) {
    return null;
  }
  const absPath = path.join(getPrivateMovieDir(slug), quality, fileName);
  if (!fsSync.existsSync(absPath)) {
    return null;
  }
  return fsSync.createReadStream(absPath);
}
