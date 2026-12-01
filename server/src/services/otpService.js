import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export function normalizeEmail(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean) || clean.length > 160) {
    return null;
  }
  return clean;
}

export function maskEmail(email) {
  const clean = normalizeEmail(email) || String(email || '');
  const [local, domain] = clean.split('@');
  if (!local || !domain) return '***';
  const head = local.slice(0, Math.min(3, local.length));
  return `${head}***@${domain}`;
}

export function normalizeIndianPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  const trimmed =
    digits.length === 12 && digits.startsWith('91')
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith('0')
        ? digits.slice(1)
        : digits;

  if (!/^[6-9]\d{9}$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 999999));
}

export function hashOtp(identifier, code) {
  return crypto
    .createHmac('sha256', env.otpHashSecret)
    .update(`${String(identifier).toLowerCase()}:${code}`)
    .digest('hex');
}

export function verifyOtpHash(identifier, code, storedHash) {
  if (!storedHash || !code) return false;
  const candidate = hashOtp(identifier, String(code).trim());
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function dispatchEmailOtp(email, code) {
  if (env.emailProvider === 'smtp' && env.smtpHost && env.smtpUser && env.smtpPass) {
    const transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure || env.smtpPort === 465,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });

    await transporter.sendMail({
      from: `"Rinkulraj Films" <${env.smtpFrom}>`,
      to: email,
      subject: `${code} — Rinkulraj Films Login OTP (Mission Shakti ra Maa)`,
      text: `Your Rinkulraj Films one-time login code is ${code}. Valid for 5 minutes. Do not share this OTP.`,
      html: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #ead7b7; border-radius: 14px; overflow: hidden;">
          <div style="background: #781017; color: #fff; padding: 18px 22px;">
            <strong style="color: #f6c453; letter-spacing: 1px;">RINKULRAJ FILMS</strong>
            <div style="font-size: 18px; font-weight: bold; margin-top: 4px;">ମିଶନ୍ ଶକ୍ତି ର ମା • Mission Shakti ra Maa</div>
          </div>
          <div style="padding: 24px 22px; background: #fdf6e7; color: #231412;">
            <p style="margin-top: 0;">Namaskar! Use the 6-digit OTP below to verify your email and access your screening ticket:</p>
            <div style="font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #ae131c; background: #fff; border: 1.5px solid #d99b26; border-radius: 10px; padding: 14px; text-align: center; margin: 16px 0;">
              ${code}
            </div>
            <p style="font-size: 13px; color: #5f4b43; margin-bottom: 0;">This OTP expires in 5 minutes. Do not share it with anyone.</p>
          </div>
        </div>
      `,
    });

    return { delivered: true, mode: 'smtp' };
  }

  if (env.isProd && !env.demoPreviewMode && env.emailProvider === 'dev') {
    throw new Error('Dev Email OTP provider cannot be used in live production without SMTP');
  }

  console.info(`[DEV EMAIL OTP] ${email} -> ${code}`);
  return { delivered: true, mode: 'dev', devOtp: code };
}
