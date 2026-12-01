import { Router } from 'express';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Movie } from '../models/Movie.js';
import { otpRateLimiter } from '../middleware/rateLimiter.js';
import {
  clearAuthCookie,
  optionalAuth,
  signAuthCookie,
} from '../middleware/authMiddleware.js';
import {
  dispatchEmailOtp,
  generateOtpCode,
  hashOtp,
  maskEmail,
  normalizeEmail,
  verifyOtpHash,
} from '../services/otpService.js';
import { getWatchEligibility } from '../services/watchPassService.js';

const router = Router();

router.post('/send-otp', otpRateLimiter, async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!email) {
      return res.status(400).json({
        ok: false,
        message: 'Please enter a valid email address.',
      });
    }

    const lang = ['or', 'hi', 'en'].includes(req.body?.lang) ? req.body.lang : 'or';
    let user = await User.findOne({ email });

    if (user?.otpLockedUntil && user.otpLockedUntil > new Date()) {
      return res.status(429).json({
        ok: false,
        message: 'Too many wrong OTP attempts. Please try again after 15 minutes.',
      });
    }

    const code = generateOtpCode();
    const otpHash = hashOtp(email, code);
    const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);
    const role = env.adminEmails.includes(email) ? 'admin' : 'viewer';

    if (!user) {
      user = await User.create({
        email,
        preferredLang: lang,
        role,
        otpHash,
        otpExpiresAt,
        otpAttempts: 0,
      });
    } else {
      user.preferredLang = lang;
      user.role = role;
      user.otpHash = otpHash;
      user.otpExpiresAt = otpExpiresAt;
      user.otpAttempts = 0;
      user.otpLockedUntil = null;
      await user.save();
    }

    const delivery = await dispatchEmailOtp(email, code);
    const allowDevOtp = !env.isProd || env.demoPreviewMode;

    return res.json({
      ok: true,
      email,
      maskedEmail: maskEmail(email),
      expiresInSeconds: 300,
      providerMode: delivery.mode,
      ...(delivery.devOtp && allowDevOtp ? { devOtp: delivery.devOtp } : {}),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/verify-otp', otpRateLimiter, async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const code = String(req.body?.otp || '').trim();
    if (!email || !/^\d{6}$/.test(code)) {
      return res.status(400).json({
        ok: false,
        message: 'Valid email address and 6-digit OTP are required.',
      });
    }

    const user = await User.findOne({ email }).select('+otpHash');
    if (!user || !user.otpHash || !user.otpExpiresAt) {
      return res.status(400).json({
        ok: false,
        message: 'Please request a fresh email OTP first.',
      });
    }

    if (user.otpLockedUntil && user.otpLockedUntil > new Date()) {
      return res.status(429).json({
        ok: false,
        message: 'OTP temporarily locked due to too many failed attempts.',
      });
    }

    if (user.otpExpiresAt <= new Date()) {
      return res.status(400).json({
        ok: false,
        message: 'OTP expired. Please request a new OTP.',
      });
    }

    const valid = verifyOtpHash(email, code, user.otpHash);
    if (!valid) {
      user.otpAttempts = (user.otpAttempts || 0) + 1;
      if (user.otpAttempts >= 5) {
        user.otpLockedUntil = new Date(Date.now() + 15 * 60 * 1000);
      }
      await user.save();
      return res.status(401).json({
        ok: false,
        message: 'Incorrect OTP. Please try again.',
      });
    }

    user.otpHash = null;
    user.otpExpiresAt = null;
    user.otpAttempts = 0;
    user.otpLockedUntil = null;
    user.lastLoginAt = new Date();
    if (env.adminEmails.includes(email)) {
      user.role = 'admin';
    }
    await user.save();

    signAuthCookie(res, user);

    const movie = await Movie.findOne({ slug: 'mission-shakti-ra-maa' }).lean();
    const eligibility = movie
      ? await getWatchEligibility(user._id, movie._id)
      : { canWatch: false, pass: null, latestPass: null };

    return res.json({
      ok: true,
      user: {
        id: user._id,
        email: user.email,
        maskedEmail: maskEmail(user.email),
        preferredLang: user.preferredLang,
        role: user.role,
      },
      eligibility,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', optionalAuth, async (req, res, next) => {
  try {
    if (!req.user) {
      return res.json({ ok: true, user: null, eligibility: null });
    }

    const movie = await Movie.findOne({ slug: 'mission-shakti-ra-maa' }).lean();
    const eligibility = movie
      ? await getWatchEligibility(req.user._id, movie._id)
      : { canWatch: false, pass: null, latestPass: null };

    const effectiveRole =
      req.user.role === 'admin' || env.adminEmails.includes(req.user.email)
        ? 'admin'
        : 'viewer';

    return res.json({
      ok: true,
      user: {
        id: req.user._id,
        email: req.user.email,
        maskedEmail: maskEmail(req.user.email),
        preferredLang: req.user.preferredLang,
        role: effectiveRole,
      },
      eligibility,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true });
});

export default router;
