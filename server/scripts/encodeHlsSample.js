import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import { env } from '../src/config/env.js';

function runFfmpeg(args, { showProgress = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, args, {
      stdio: showProgress ? ['ignore', 'ignore', 'inherit'] : ['ignore', 'ignore', 'pipe'],
    });

    let stderrTail = '';
    if (!showProgress && child.stderr) {
      child.stderr.on('data', (chunk) => {
        stderrTail = (stderrTail + chunk.toString('utf8')).slice(-4000);
      });
    }

    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`ffmpeg exited with code ${code}${stderrTail ? `: ${stderrTail}` : ''}`));
      }
    });
  });
}

async function computeDirectoryBytes(dirPath) {
  let total = 0;
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const abs = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      total += await computeDirectoryBytes(abs);
    } else if (entry.isFile()) {
      const stat = await fs.stat(abs);
      total += stat.size;
    }
  }
  return total;
}

export async function generateEncryptedHls(
  inputMp4Path = null,
  slug = 'mission-shakti-ra-maa',
  options = {}
) {
  if (!ffmpegPath) {
    throw new Error('ffmpeg-static binary not found');
  }

  const showProgress = Boolean(options.showProgress);
  const hlsTimeSeconds = String(options.hlsTimeSeconds || (inputMp4Path ? 6 : 4));

  const targetDir = path.join(env.serverDir, 'storage', 'private', slug);
  const dir360 = path.join(targetDir, '360p');
  const dir720 = path.join(targetDir, '720p');

  await fs.mkdir(dir360, { recursive: true });
  await fs.mkdir(dir720, { recursive: true });

  const keyPath = path.join(targetDir, 'enc.key');
  const keyInfoPath = path.join(targetDir, 'enc.keyinfo');

  const aesKey = crypto.randomBytes(16);
  const ivHex = crypto.randomBytes(16).toString('hex');
  await fs.writeFile(keyPath, aesKey);

  // ffmpeg keyinfo format: Line 1 = URI written in .m3u8, Line 2 = key file path, Line 3 = IV hex
  const keyInfoContent = `enc.key\n${keyPath}\n${ivHex}\n`;
  await fs.writeFile(keyInfoPath, keyInfoContent, 'utf8');

  const inputArgs = inputMp4Path
    ? ['-i', path.resolve(inputMp4Path)]
    : [
        '-f',
        'lavfi',
        '-i',
        'color=c=#180c0d:s=1280x720:d=24:r=24,drawbox=x=40:y=40:w=1200:h=640:color=#d9a441@0.35:t=4',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=432:duration=24',
      ];

  const logArgs = showProgress ? ['-loglevel', 'warning', '-stats'] : ['-loglevel', 'error'];

  // Encode 720p AES-128 HLS
  if (showProgress) {
    console.info(`[1/2] Encoding 720p AES-128 HLS (${hlsTimeSeconds}s segments)...`);
  }
  await runFfmpeg(
    [
      '-y',
      ...logArgs,
      ...inputArgs,
      '-vf',
      'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-g',
      '48',
      '-sc_threshold',
      '0',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-hls_time',
      hlsTimeSeconds,
      '-hls_playlist_type',
      'vod',
      '-hls_key_info_file',
      keyInfoPath,
      '-hls_segment_filename',
      path.join(dir720, 'seg_%03d.ts'),
      path.join(dir720, 'index.m3u8'),
    ],
    { showProgress }
  );

  // Encode 360p AES-128 HLS for low-bandwidth village 3G/4G networks
  if (showProgress) {
    console.info(`[2/2] Encoding 360p AES-128 HLS (${hlsTimeSeconds}s segments)...`);
  }
  await runFfmpeg(
    [
      '-y',
      ...logArgs,
      ...inputArgs,
      '-vf',
      'scale=640:360:force_original_aspect_ratio=decrease,pad=640:360:(ow-iw)/2:(oh-ih)/2',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '26',
      '-g',
      '48',
      '-sc_threshold',
      '0',
      '-c:a',
      'aac',
      '-b:a',
      '96k',
      '-hls_time',
      hlsTimeSeconds,
      '-hls_playlist_type',
      'vod',
      '-hls_key_info_file',
      keyInfoPath,
      '-hls_segment_filename',
      path.join(dir360, 'seg_%03d.ts'),
      path.join(dir360, 'index.m3u8'),
    ],
    { showProgress }
  );

  const masterPlaylist = [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    '#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360',
    '360p/index.m3u8',
    '#EXT-X-STREAM-INF:BANDWIDTH=2400000,RESOLUTION=1280x720',
    '720p/index.m3u8',
    '',
  ].join('\n');

  await fs.writeFile(path.join(targetDir, 'master.m3u8'), masterPlaylist, 'utf8');
  await fs.rm(keyInfoPath, { force: true });

  const totalBytes = await computeDirectoryBytes(targetDir);
  return {
    targetDir,
    qualities: ['360p', '720p'],
    totalBytes,
    totalMb: Number((totalBytes / (1024 * 1024)).toFixed(2)),
  };
}

if (process.argv[1] && process.argv[1].endsWith('encodeHlsSample.js')) {
  const customInput = process.argv[2] || null;
  if (customInput) {
    console.info(`Encoding movie from ${path.resolve(customInput)}...`);
  }
  generateEncryptedHls(customInput, 'mission-shakti-ra-maa', { showProgress: true })
    .then((res) => {
      console.info(
        `[HLS Ready] Encrypted AES-128 HLS generated at ${res.targetDir} (Total size: ${res.totalMb} MB — fits Cloudflare R2 10 GB Free Tier: ${res.totalBytes < 10 * 1024 * 1024 * 1024 ? 'YES' : 'EXCEEDS 10 GB'})`
      );
    })
    .catch((err) => {
      console.error('[HLS Generation Error]', err);
      process.exit(1);
    });
}
