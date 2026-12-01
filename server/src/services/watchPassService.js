import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { WatchPass } from '../models/WatchPass.js';

export async function syncExpiredPasses(userId, movieId) {
  const now = new Date();
  await WatchPass.updateMany(
    {
      userId,
      movieId,
      status: 'ACTIVE_UNUSED',
      unusedExpiresAt: { $lte: now },
    },
    { $set: { status: 'EXPIRED' } }
  );

  await WatchPass.updateMany(
    {
      userId,
      movieId,
      status: 'IN_PROGRESS',
      watchWindowExpiresAt: { $lte: now },
    },
    {
      $set: {
        status: 'CONSUMED',
        consumedAt: now,
        activeSessionId: null,
      },
    }
  );
}

export async function getWatchEligibility(userId, movieId) {
  await syncExpiredPasses(userId, movieId);

  const activePass = await WatchPass.findOne({
    userId,
    movieId,
    status: { $in: ['IN_PROGRESS', 'ACTIVE_UNUSED'] },
  }).sort({ createdAt: -1 });

  if (activePass) {
    return {
      canWatch: true,
      pass: activePass,
      latestPass: activePass,
    };
  }

  const latestPass = await WatchPass.findOne({ userId, movieId }).sort({
    createdAt: -1,
  });

  return {
    canWatch: false,
    pass: null,
    latestPass,
  };
}

export function issueMasterStreamToken({ userId, passId, sessionId, expiresInSeconds = 43200 }) {
  const safeTtl = Math.max(300, Math.min(43200, Math.floor(expiresInSeconds)));
  return jwt.sign(
    {
      uid: String(userId),
      pid: String(passId),
      sid: sessionId,
      scope: 'master',
    },
    env.streamSigningSecret,
    { expiresIn: safeTtl }
  );
}

export async function startPlaybackSession(userId, movieId) {
  await syncExpiredPasses(userId, movieId);

  const pass = await WatchPass.findOne({
    userId,
    movieId,
    status: { $in: ['IN_PROGRESS', 'ACTIVE_UNUSED'] },
  }).sort({ createdAt: -1 });

  if (!pass) {
    const latest = await WatchPass.findOne({ userId, movieId }).sort({ createdAt: -1 });
    return { ok: false, reason: latest?.status === 'CONSUMED' ? 'CONSUMED' : 'NO_ACTIVE_PASS', latest };
  }

  const now = new Date();
  const newSessionId = crypto.randomUUID();

  if (pass.status === 'ACTIVE_UNUSED') {
    pass.status = 'IN_PROGRESS';
    pass.activatedAt = now;
    pass.watchWindowExpiresAt = new Date(
      now.getTime() + env.watchWindowHours * 60 * 60 * 1000
    );
  }

  pass.activeSessionId = newSessionId;
  await pass.save();

  const remainingWindowSeconds = pass.watchWindowExpiresAt
    ? Math.ceil((pass.watchWindowExpiresAt.getTime() - now.getTime()) / 1000)
    : env.watchWindowHours * 3600;

  const streamToken = issueMasterStreamToken({
    userId,
    passId: pass._id,
    sessionId: newSessionId,
    expiresInSeconds: remainingWindowSeconds,
  });

  return {
    ok: true,
    pass,
    sessionId: newSessionId,
    streamToken,
  };
}

export async function recordPlaybackHeartbeat({
  userId,
  passId,
  sessionId,
  positionSeconds = 0,
  durationSeconds = 0,
}) {
  const pass = await WatchPass.findOne({ _id: passId, userId });
  if (!pass) {
    return { ok: false, status: 404, code: 'PASS_NOT_FOUND' };
  }

  const now = new Date();
  if (
    pass.status === 'IN_PROGRESS' &&
    pass.watchWindowExpiresAt &&
    pass.watchWindowExpiresAt <= now
  ) {
    pass.status = 'CONSUMED';
    pass.consumedAt = now;
    pass.activeSessionId = null;
    await pass.save();
  }

  if (pass.status === 'CONSUMED' || pass.status === 'EXPIRED' || pass.status === 'REVOKED') {
    return { ok: false, status: 403, code: 'PASS_CONSUMED', pass };
  }

  if (pass.activeSessionId !== sessionId) {
    return { ok: false, status: 409, code: 'SESSION_SUPERSEDED', pass };
  }

  const cleanPos = Math.max(0, Number(positionSeconds) || 0);
  const cleanDuration = Math.max(1, Number(durationSeconds) || 1);
  const pct = Math.min(100, Math.round((cleanPos / cleanDuration) * 1000) / 10);

  pass.lastPositionSeconds = Math.max(pass.lastPositionSeconds || 0, cleanPos);
  pass.maxWatchedPercent = Math.max(pass.maxWatchedPercent || 0, pct);

  if (pass.maxWatchedPercent >= env.completionThresholdPercent) {
    pass.status = 'CONSUMED';
    pass.consumedAt = now;
    pass.activeSessionId = null;
    await pass.save();
    return {
      ok: true,
      consumed: true,
      pass,
      streamToken: null,
    };
  }

  await pass.save();
  const streamToken = issueMasterStreamToken({
    userId,
    passId: pass._id,
    sessionId,
  });

  return {
    ok: true,
    consumed: false,
    pass,
    streamToken,
    remainingSeconds: Math.max(
      0,
      Math.floor((pass.watchWindowExpiresAt.getTime() - now.getTime()) / 1000)
    ),
  };
}
