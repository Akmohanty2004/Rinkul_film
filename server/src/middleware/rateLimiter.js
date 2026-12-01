import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

export const otpRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
  message: {
    ok: false,
    message: 'Too many OTP requests. Please wait a few minutes and try again.',
  },
});

export const paymentRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
  message: {
    ok: false,
    message: 'Too many payment requests. Please pause briefly and retry.',
  },
});
