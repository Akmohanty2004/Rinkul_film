import crypto from 'node:crypto';
import { Router } from 'express';
import { env } from '../config/env.js';
import { optionalAuth, requireAdmin, requireAuth, signAuthCookie } from '../middleware/authMiddleware.js';
import { otpRateLimiter } from '../middleware/rateLimiter.js';
import { maskEmail, normalizeEmail } from '../services/otpService.js';
import { PaymentOrder } from '../models/PaymentOrder.js';
import { WatchPass } from '../models/WatchPass.js';
import { ShgBooking } from '../models/ShgBooking.js';
import { User } from '../models/User.js';
import { Movie } from '../models/Movie.js';
import { ODISHA_DISTRICTS } from '../constants/odishaDistricts.js';

const router = Router();

router.post('/unlock', otpRateLimiter, optionalAuth, async (req, res, next) => {
  try {
    if (!env.adminPasscode) {
      return res.status(403).json({
        ok: false,
        message: 'Admin passcode login is disabled. Set ADMIN_PASSCODE in .env or use Admin OTP.',
      });
    }

    const passcodeInput = String(req.body?.passcode || '');
    const a = Buffer.from(passcodeInput, 'utf8');
    const b = Buffer.from(env.adminPasscode, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(401).json({
        ok: false,
        message: 'Incorrect Producer Admin passcode.',
      });
    }

    const cleanEmail =
      normalizeEmail(req.body?.email) ||
      req.user?.email ||
      env.adminEmails[0] ||
      'admin@rinkulrajfilms.com';

    let user = await User.findOne({ email: cleanEmail });
    if (!user) {
      user = await User.create({
        email: cleanEmail,
        preferredLang: 'or',
        role: 'admin',
        lastLoginAt: new Date(),
      });
    } else {
      user.role = 'admin';
      user.lastLoginAt = new Date();
      await user.save();
    }

    signAuthCookie(res, user);

    return res.json({
      ok: true,
      user: {
        id: user._id,
        email: user.email,
        maskedEmail: maskEmail(user.email),
        preferredLang: user.preferredLang,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.use(requireAuth, requireAdmin);

router.get('/overview', async (_req, res, next) => {
  try {
    const [
      allOrders,
      passStats,
      allPasses,
      allBookings,
      allUsers,
      movie,
    ] = await Promise.all([
      PaymentOrder.find({})
        .sort({ createdAt: -1 })
        .limit(150)
        .populate('userId', 'email')
        .populate('shgBookingId', 'groupName village district')
        .lean(),
      WatchPass.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      WatchPass.find({})
        .sort({ createdAt: -1 })
        .limit(150)
        .populate('userId', 'email')
        .populate('paymentOrderId', 'razorpayOrderId amountPaise orderType paymentMethod')
        .lean(),
      ShgBooking.find({}).sort({ isShowcase: 1, createdAt: -1 }).limit(150).lean(),
      User.find({}).sort({ createdAt: -1 }).limit(150).lean(),
      Movie.findOne({ slug: 'mission-shakti-ra-maa' }).select('-privateStreamSlug').lean(),
    ]);

    const paidOrders = allOrders.filter((o) => o.status === 'PAID');
    const createdOrders = allOrders.filter((o) => o.status === 'CREATED');
    const failedOrders = allOrders.filter((o) => o.status === 'FAILED');
    const totalRevenueInr = paidOrders.reduce((sum, o) => sum + o.amountPaise / 100, 0);

    const passesByStatus = passStats.reduce((acc, row) => {
      acc[row._id] = row.count;
      return acc;
    }, {});

    const shgUserBookings = allBookings.filter((b) => !b.isShowcase);
    const shgPaidCount = shgUserBookings.filter((b) => b.paymentStatus === 'PAID').length;
    const shgPendingCount = shgUserBookings.filter((b) => b.paymentStatus === 'PENDING').length;

    return res.json({
      ok: true,
      districts: ODISHA_DISTRICTS,
      summary: {
        totalPaidOrders: paidOrders.length,
        totalPendingOrders: createdOrders.length,
        totalFailedOrders: failedOrders.length,
        individualPaidCount: paidOrders.filter((o) => o.orderType === 'INDIVIDUAL_PPV').length,
        shgOrderPaidCount: paidOrders.filter((o) => o.orderType === 'SHG_GROUP_PASS').length,
        totalRevenueInr,
        passesByStatus,
        totalUsers: allUsers.length,
        shgBookingsSubmitted: shgUserBookings.length,
        shgPaidCount,
        shgPendingCount,
        shgShowcaseCount: allBookings.filter((b) => b.isShowcase).length,
      },
      payments: allOrders.map((o) => ({
        id: o._id,
        razorpayOrderId: o.razorpayOrderId,
        razorpayPaymentId: o.razorpayPaymentId || '-',
        orderType: o.orderType,
        amountInr: o.amountPaise / 100,
        status: o.status,
        providerMode: o.providerMode,
        paymentMethod: o.paymentMethod || 'upi',
        email: o.userId?.email || 'N/A',
        shgGroup: o.shgBookingId
          ? `${o.shgBookingId.groupName} (${o.shgBookingId.district})`
          : null,
        paidAt: o.paidAt,
        createdAt: o.createdAt,
      })),
      passes: allPasses.map((p) => ({
        id: p._id,
        ticketCode: p.ticketCode,
        passType: p.passType,
        status: p.status,
        email: p.userId?.email || 'N/A',
        orderId: p.paymentOrderId?.razorpayOrderId || '-',
        amountInr: p.paymentOrderId ? p.paymentOrderId.amountPaise / 100 : 10,
        maxWatchedPercent: p.maxWatchedPercent || 0,
        lastPositionSeconds: p.lastPositionSeconds || 0,
        activatedAt: p.activatedAt,
        watchWindowExpiresAt: p.watchWindowExpiresAt,
        consumedAt: p.consumedAt,
        createdAt: p.createdAt,
      })),
      shgBookings: allBookings,
      users: allUsers.map((u) => ({
        id: u._id,
        email: u.email,
        preferredLang: u.preferredLang,
        role: u.role,
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
      })),
      movie,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/shg', async (req, res, next) => {
  try {
    const {
      groupName,
      village,
      block = '',
      district,
      leaderName = 'SHG Coordinator',
      mobile = '',
      womenCount = 20,
      showDate,
      venue = 'Panchayat Ghar',
      statusTag = 'OPEN',
      isShowcase = true,
    } = req.body || {};

    if (!groupName?.trim() || !village?.trim() || !district?.trim() || !showDate?.trim()) {
      return res.status(400).json({
        ok: false,
        message: 'groupName, village, district, and showDate are required',
      });
    }

    const created = await ShgBooking.create({
      groupName: groupName.trim(),
      village: village.trim(),
      block: String(block || '').trim(),
      district: district.trim(),
      leaderName: leaderName.trim(),
      mobile: String(mobile || '').trim(),
      womenCount: Math.max(1, Number(womenCount) || 20),
      showDate: showDate.trim(),
      venue,
      isShowcase: Boolean(isShowcase),
      seatsAvailable: 20,
      scheduleText: `${showDate.trim()} • ${venue}`,
      statusTag,
      paymentStatus: isShowcase ? 'SHOWCASE' : 'PAID',
    });

    return res.status(201).json({ ok: true, booking: created });
  } catch (err) {
    return next(err);
  }
});

router.patch('/shg/:id', async (req, res, next) => {
  try {
    const updates = {};
    if (['OPEN', 'FILLING_FAST', 'BOOKED'].includes(req.body?.statusTag)) {
      updates.statusTag = req.body.statusTag;
    }
    if (['SHOWCASE', 'PENDING', 'PAID'].includes(req.body?.paymentStatus)) {
      updates.paymentStatus = req.body.paymentStatus;
    }

    const updated = await ShgBooking.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ ok: false, message: 'SHG booking not found' });
    }
    return res.json({ ok: true, booking: updated });
  } catch (err) {
    return next(err);
  }
});

router.delete('/shg/:id', async (req, res, next) => {
  try {
    const deleted = await ShgBooking.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ ok: false, message: 'SHG booking not found' });
    }
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.patch('/passes/:id', async (req, res, next) => {
  try {
    const nextStatus = req.body?.status;
    if (!['ACTIVE_UNUSED', 'REVOKED'].includes(nextStatus)) {
      return res.status(400).json({ ok: false, message: 'Invalid pass status change' });
    }

    const setFields =
      nextStatus === 'ACTIVE_UNUSED'
        ? {
            status: 'ACTIVE_UNUSED',
            activatedAt: null,
            watchWindowExpiresAt: null,
            consumedAt: null,
            activeSessionId: null,
            lastPositionSeconds: 0,
            maxWatchedPercent: 0,
            unusedExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          }
        : { status: 'REVOKED', activeSessionId: null };

    const updated = await WatchPass.findByIdAndUpdate(
      req.params.id,
      { $set: setFields },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ ok: false, message: 'WatchPass not found' });
    }
    return res.json({ ok: true, pass: updated });
  } catch (err) {
    return next(err);
  }
});

router.patch('/movie', async (req, res, next) => {
  try {
    const updates = {};
    const fields = [
      'individualPriceInr',
      'shgGroupPriceInr',
      'communityGoalCurrent',
      'communityGoalTarget',
    ];
    for (const f of fields) {
      if (req.body?.[f] !== undefined && Number(req.body[f]) > 0) {
        updates[f] = Number(req.body[f]);
      }
    }
    if (req.body?.trailerYoutubeId && typeof req.body.trailerYoutubeId === 'string') {
      updates.trailerYoutubeId = req.body.trailerYoutubeId.trim();
    }

    const movie = await Movie.findOneAndUpdate(
      { slug: 'mission-shakti-ra-maa' },
      { $set: updates },
      { new: true }
    )
      .select('-privateStreamSlug')
      .lean();

    return res.json({ ok: true, movie });
  } catch (err) {
    return next(err);
  }
});

export default router;
