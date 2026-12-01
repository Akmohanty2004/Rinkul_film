import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../../..');

dotenv.config({ path: path.join(ROOT_DIR, '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';
const demoPreviewMode = process.env.DEMO_PREVIEW_MODE === 'true';

const razorpayKeyId = (process.env.RAZORPAY_KEY_ID || '').trim();
const razorpayKeySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
const hasRealRazorpay = Boolean(
  razorpayKeyId &&
    razorpayKeySecret &&
    !razorpayKeyId.includes('your_') &&
    !razorpayKeySecret.includes('your_')
);

if (isProd && !demoPreviewMode && !hasRealRazorpay) {
  throw new Error(
    'Production startup blocked: RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be set in production (or set DEMO_PREVIEW_MODE=true for client preview).'
  );
}

const adminEmails = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

const adminPhones = (process.env.ADMIN_PHONES || '')
  .split(',')
  .map((s) => s.trim().replace(/^\+91/, ''))
  .filter(Boolean);

const adminPasscode =
  (process.env.ADMIN_PASSCODE || '').trim() || (isProd ? '' : 'RinkulAdmin@2026');

const vercelBaseUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';

export const env = Object.freeze({
  rootDir: ROOT_DIR,
  serverDir: path.resolve(__dirname, '../..'),
  clientDir: path.resolve(ROOT_DIR, 'client'),
  nodeEnv,
  isProd,
  demoPreviewMode,
  port: Number(process.env.PORT || 5000),
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || vercelBaseUrl || 'http://localhost:5000').replace(
    /\/+$/,
    ''
  ),
  clientDevUrl: (process.env.CLIENT_DEV_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rinkulraj_films',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_jwt_secret_change_me',
  streamSigningSecret: process.env.STREAM_SIGNING_SECRET || 'dev_only_stream_secret_change_me',
  otpHashSecret: process.env.OTP_HASH_SECRET || 'dev_only_otp_secret_change_me',
  razorpayKeyId,
  razorpayKeySecret,
  razorpayWebhookSecret:
    (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim() || 'dev_only_webhook_secret',
  hasRealRazorpay,
  emailProvider: (process.env.EMAIL_PROVIDER || 'dev').toLowerCase(),
  smtpHost: (process.env.SMTP_HOST || '').trim(),
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: (process.env.SMTP_USER || '').trim(),
  smtpPass: (process.env.SMTP_PASS || '').trim(),
  smtpFrom:
    (process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@rinkulrajfilms.com').trim(),
  adminEmails,
  adminPhones,
  adminPasscode,
  streamProvider: (process.env.STREAM_PROVIDER || 'local').toLowerCase(),
  cloudflareAccountId: process.env.CLOUDFLARE_ACCOUNT_ID || '',
  r2AccessKeyId: process.env.R2_ACCESS_KEY_ID || '',
  r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
  r2BucketName: process.env.R2_BUCKET_NAME || '',
  bunnyCdnHost: process.env.BUNNY_CDN_HOST || '',
  bunnyTokenAuthKey: process.env.BUNNY_TOKEN_AUTH_KEY || '',
  bunnyVideoGuid: process.env.BUNNY_VIDEO_GUID || '',
  watchWindowHours: 12,
  unusedPassDays: 7,
  completionThresholdPercent: 92,
});
