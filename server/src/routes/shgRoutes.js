import { Router } from 'express';
import { ShgBooking } from '../models/ShgBooking.js';
import { optionalAuth } from '../middleware/authMiddleware.js';
import { normalizeIndianPhone } from '../services/otpService.js';
import { ODISHA_DISTRICTS } from '../constants/odishaDistricts.js';

const router = Router();

const ALLOWED_VENUES = [
  'Gaon School',
  'Panchayat Ghar',
  'Mandir Prangan',
  'Home',
  'Community Hall',
];

router.get('/districts', (_req, res) => {
  return res.json({ ok: true, districts: ODISHA_DISTRICTS });
});

router.get('/centers', async (req, res, next) => {
  try {
    const district = String(req.query.district || '').trim();
    const search = String(req.query.q || '').trim();

    const filter = {
      $or: [{ isShowcase: true }, { paymentStatus: 'PAID' }],
    };

    if (district && district.toLowerCase() !== 'all') {
      filter.district = new RegExp(`^${district.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }

    if (search) {
      const safeRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = [
        {
          $or: [
            { groupName: safeRegex },
            { village: safeRegex },
            { block: safeRegex },
            { district: safeRegex },
          ],
        },
      ];
    }

    const centers = await ShgBooking.find(filter)
      .sort({ isShowcase: -1, createdAt: -1 })
      .limit(100)
      .select('-mobile')
      .lean();

    return res.json({ ok: true, centers, districts: ODISHA_DISTRICTS });
  } catch (err) {
    return next(err);
  }
});

router.post('/bookings', optionalAuth, async (req, res, next) => {
  try {
    const {
      groupName,
      village,
      block = '',
      district,
      leaderName,
      mobile,
      womenCount = 20,
      showDate,
      venue = 'Gaon School',
    } = req.body || {};

    if (
      !groupName?.trim() ||
      !village?.trim() ||
      !district?.trim() ||
      !leaderName?.trim() ||
      !showDate?.trim()
    ) {
      return res.status(400).json({
        ok: false,
        message: 'Please fill all required (*) SHG booking fields.',
      });
    }

    const cleanPhone = normalizeIndianPhone(mobile);
    if (!cleanPhone) {
      return res.status(400).json({
        ok: false,
        message: 'Please enter a valid 10-digit mobile number.',
      });
    }

    const safeVenue = ALLOWED_VENUES.includes(venue) ? venue : 'Gaon School';
    const booking = await ShgBooking.create({
      groupName: groupName.trim(),
      village: village.trim(),
      block: String(block || '').trim(),
      district: district.trim(),
      leaderName: leaderName.trim(),
      mobile: cleanPhone,
      womenCount: Math.max(1, Math.min(500, Number(womenCount) || 20)),
      showDate: showDate.trim(),
      venue: safeVenue,
      isShowcase: false,
      seatsAvailable: 0,
      scheduleText: `${showDate.trim()} • ${safeVenue}`,
      statusTag: 'BOOKED',
      paymentStatus: 'PENDING',
      userId: req.user?._id || null,
    });

    return res.status(201).json({
      ok: true,
      booking: {
        id: booking._id,
        groupName: booking.groupName,
        village: booking.village,
        block: booking.block,
        district: booking.district,
        leaderName: booking.leaderName,
        womenCount: booking.womenCount,
        showDate: booking.showDate,
        venue: booking.venue,
        paymentStatus: booking.paymentStatus,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
