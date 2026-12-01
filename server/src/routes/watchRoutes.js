import { Router } from 'express';
import { Movie } from '../models/Movie.js';
import { PaymentOrder } from '../models/PaymentOrder.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { maskEmail } from '../services/otpService.js';
import {
  getWatchEligibility,
  recordPlaybackHeartbeat,
  startPlaybackSession,
} from '../services/watchPassService.js';

const router = Router();

router.get('/movie', async (_req, res, next) => {
  try {
    const movie = await Movie.findOne({ slug: 'mission-shakti-ra-maa' })
      .select('-privateStreamSlug')
      .lean();
    if (!movie) {
      return res.status(404).json({ ok: false, message: 'Movie metadata not found' });
    }

    const paidOrdersCount = await PaymentOrder.countDocuments({ status: 'PAID' });

    return res.json({
      ok: true,
      movie,
      stats: {
        verifiedOnlineTickets: paidOrdersCount,
        communityGoalTarget: movie.communityGoalTarget,
        communityGoalCurrent: movie.communityGoalCurrent + paidOrdersCount,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/eligibility', requireAuth, async (req, res, next) => {
  try {
    const movie = await Movie.findOne({ slug: 'mission-shakti-ra-maa' }).lean();
    if (!movie) {
      return res.status(404).json({ ok: false, message: 'Movie not found' });
    }
    const eligibility = await getWatchEligibility(req.user._id, movie._id);
    return res.json({ ok: true, ...eligibility });
  } catch (err) {
    return next(err);
  }
});

router.post('/start', requireAuth, async (req, res, next) => {
  try {
    const movie = await Movie.findOne({ slug: 'mission-shakti-ra-maa' }).lean();
    if (!movie) {
      return res.status(404).json({ ok: false, message: 'Movie not found' });
    }

    const started = await startPlaybackSession(req.user._id, movie._id);
    if (!started.ok) {
      return res.status(403).json({
        ok: false,
        reason: started.reason,
        latestPass: started.latest,
        message:
          started.reason === 'CONSUMED'
            ? 'Your one-time screening pass has already been used. Pay ₹10 to watch again.'
            : 'No active watch pass found. Please pay ₹10 to unlock this screening.',
      });
    }

    const { pass, sessionId, streamToken } = started;
    return res.json({
      ok: true,
      pass: {
        id: pass._id,
        ticketCode: pass.ticketCode,
        status: pass.status,
        passType: pass.passType,
        activatedAt: pass.activatedAt,
        watchWindowExpiresAt: pass.watchWindowExpiresAt,
        lastPositionSeconds: pass.lastPositionSeconds,
        maxWatchedPercent: pass.maxWatchedPercent,
      },
      sessionId,
      streamToken,
      streamUrl: `/api/stream/${pass._id}/master.m3u8?token=${encodeURIComponent(streamToken)}`,
      watermark: {
        maskedEmail: maskEmail(req.user.email),
        ticketCode: pass.ticketCode,
      },
      movie: {
        title: movie.titles,
        runtimeSeconds: movie.runtimeSeconds,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/heartbeat', requireAuth, async (req, res, next) => {
  try {
    const { passId, sessionId, positionSeconds, durationSeconds } = req.body || {};
    if (!passId || !sessionId) {
      return res.status(400).json({ ok: false, message: 'passId and sessionId are required' });
    }

    const result = await recordPlaybackHeartbeat({
      userId: req.user._id,
      passId,
      sessionId,
      positionSeconds,
      durationSeconds,
    });

    if (!result.ok) {
      return res.status(result.status || 403).json({
        ok: false,
        code: result.code,
        message:
          result.code === 'SESSION_SUPERSEDED'
            ? 'This pass was opened on another device or tab.'
            : 'Your one-time screening pass is no longer active.',
      });
    }

    return res.json({
      ok: true,
      consumed: result.consumed,
      maxWatchedPercent: result.pass.maxWatchedPercent,
      lastPositionSeconds: result.pass.lastPositionSeconds,
      remainingSeconds: result.remainingSeconds ?? 0,
      streamToken: result.streamToken,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
