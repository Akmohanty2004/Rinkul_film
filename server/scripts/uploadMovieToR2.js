import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import {
  PutBucketCorsCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { env } from '../src/config/env.js';

const R2_FREE_TIER_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB/month Cloudflare R2 Free Tier

function getContentType(fileName) {
  if (fileName.endsWith('.m3u8')) return 'application/vnd.apple.mpegurl';
  if (fileName.endsWith('.ts')) return 'video/mp2t';
  if (fileName.endsWith('.key')) return 'application/octet-stream';
  return 'application/octet-stream';
}

async function collectFiles(baseDir, currentDir = baseDir) {
  const entries = await fs.readdir(currentDir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const absPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await collectFiles(baseDir, absPath)));
    } else if (entry.isFile() && !entry.name.endsWith('.keyinfo')) {
      const stat = await fs.stat(absPath);
      const relPosix = path.relative(baseDir, absPath).split(path.sep).join('/');
      results.push({ absPath, relPosix, size: stat.size });
    }
  }
  return results;
}

function getCorsOrigins() {
  const configured = (process.env.R2_CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return configured.length > 0 ? configured : ['*'];
}

async function runWithConcurrency(items, concurrency, worker) {
  let nextIndex = 0;
  async function runner() {
    while (nextIndex < items.length) {
      const idx = nextIndex;
      nextIndex += 1;
      await worker(items[idx], idx);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => runner())
  );
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has('--dry-run');
  const corsOnly = args.has('--cors-only');
  const slug =
    process.argv.find((a) => a.startsWith('--slug='))?.split('=')[1] ||
    'mission-shakti-ra-maa';

  const sourceDir = path.join(env.serverDir, 'storage', 'private', slug);
  if (!corsOnly) {
    if (!fsSync.existsSync(path.join(sourceDir, 'master.m3u8'))) {
      console.error(
        `[R2 Upload Error] Encoded HLS not found at ${sourceDir}\nRun first:\n  npm run encode:movie -- "C:\\path\\to\\your-movie.mp4"`
      );
      process.exit(1);
    }
    const encKeyStat = await fs.stat(path.join(sourceDir, 'enc.key')).catch(() => null);
    if (!encKeyStat || encKeyStat.size !== 16) {
      console.error('[R2 Upload Error] Missing or invalid 16-byte enc.key in encoded HLS folder.');
      process.exit(1);
    }
  }

  const files = corsOnly ? [] : await collectFiles(sourceDir);
  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
  const totalMb = (totalBytes / (1024 * 1024)).toFixed(2);
  const totalGb = (totalBytes / (1024 * 1024 * 1024)).toFixed(3);

  if (!corsOnly) {
    console.info(
      `[R2 Plan] Found ${files.length} files (${totalMb} MB / ${totalGb} GB) at ${sourceDir}`
    );
    if (totalBytes > R2_FREE_TIER_BYTES) {
      console.warn(
        '[R2 Warning] Encoded folder exceeds 10 GB free storage tier. Re-encode with higher CRF or single 720p/360p pass to stay inside free 10 GB.'
      );
    } else {
      console.info('[R2 Plan] Fits cleanly inside Cloudflare R2 10 GB/month Free Storage tier.');
    }
  }

  if (dryRun) {
    console.info('[R2 Dry Run] Validation complete — no Cloudflare R2 network calls performed.');
    return;
  }

  const missing = [
    ['CLOUDFLARE_ACCOUNT_ID', env.cloudflareAccountId],
    ['R2_ACCESS_KEY_ID', env.r2AccessKeyId],
    ['R2_SECRET_ACCESS_KEY', env.r2SecretAccessKey],
    ['R2_BUCKET_NAME', env.r2BucketName],
  ].filter(([, val]) => !val);

  if (missing.length > 0) {
    console.error(
      `[R2 Config Missing] Set these variables in .env before uploading:\n  ${missing
        .map(([k]) => k)
        .join('\n  ')}`
    );
    process.exit(1);
  }

  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${env.cloudflareAccountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: env.r2AccessKeyId,
      secretAccessKey: env.r2SecretAccessKey,
    },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });

  const allowedOrigins = getCorsOrigins();
  console.info(
    `[1/2] Applying Cloudflare R2 bucket CORS policy on "${env.r2BucketName}" (origins: ${allowedOrigins.join(', ')})...`
  );
  await client.send(
    new PutBucketCorsCommand({
      Bucket: env.r2BucketName,
      CORSConfiguration: {
        CORSRules: [
          {
            AllowedOrigins: allowedOrigins,
            AllowedMethods: ['GET', 'HEAD'],
            AllowedHeaders: ['*'],
            ExposeHeaders: ['Content-Length', 'Content-Range', 'ETag'],
            MaxAgeSeconds: 3600,
          },
        ],
      },
    })
  );

  if (corsOnly) {
    console.info('[Done] Cloudflare R2 bucket CORS policy updated.');
    return;
  }

  console.info(`[2/2] Uploading ${files.length} encrypted HLS files to movies/${slug}/ ...`);
  let uploadedCount = 0;
  await runWithConcurrency(files, 6, async (file) => {
    const key = `movies/${slug}/${file.relPosix}`;
    const body = await fs.readFile(file.absPath);
    await client.send(
      new PutObjectCommand({
        Bucket: env.r2BucketName,
        Key: key,
        Body: body,
        ContentType: getContentType(file.relPosix),
        CacheControl: file.relPosix.endsWith('.ts')
          ? 'private, max-age=86400'
          : 'private, no-store',
      })
    );
    uploadedCount += 1;
    if (uploadedCount === files.length || uploadedCount % 25 === 0) {
      console.info(`  Uploaded ${uploadedCount}/${files.length} (${file.relPosix})`);
    }
  });

  console.info(
    `[R2 Complete] Uploaded ${files.length} files (${totalMb} MB) to R2 bucket "${env.r2BucketName}" under movies/${slug}/.\nSet STREAM_PROVIDER=cloudflare_r2 in Vercel & redeploy.`
  );
}

main().catch((err) => {
  console.error('[R2 Upload Error]', err);
  process.exit(1);
});
