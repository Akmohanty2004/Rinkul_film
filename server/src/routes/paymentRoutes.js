import crypto from 'node:crypto';
import { Router } from 'express';
import { env } from '../config/env.js';
import { Movie } from '../models/Movie.js';
import { PaymentOrder } from '../models/PaymentOrder.js';
import { WatchPass } from '../models/WatchPass.js';
import { ShgBooking } from '../models/ShgBooking.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { paymentRateLimiter } from '../middleware/rateLimiter.js';
import {
  createGatewayOrder,
  fulfillPaidOrder,
  getServerPricePaise,
  signCheckoutPayload,
  verifyCheckoutSignature,
} from '../services/razorpayService.js';

const router = Router();

router.post('/create-order', requireAuth, paymentRateLimiter, async (req, res, next) => {
  try {
    const orderType =
      req.body?.orderType === 'SHG_GROUP_PASS' ? 'SHG_GROUP_PASS' : 'INDIVIDUAL_PPV';
    const shgBookingId = req.body?.shgBookingId || null;

    const movie = await Movie.findOne({ slug: 'mission-shakti-ra-maa' });
    if (!movie) {
      return res.status(404).json({ ok: false, message: 'Movie catalog not initialized' });
    }

    if (orderType === 'SHG_GROUP_PASS' && shgBookingId) {
      const booking = await ShgBooking.findById(shgBookingId);
      if (!booking) {
        return res.status(404).json({ ok: false, message: 'SHG booking not found' });
      }
    }

    const amountPaise =
      orderType === 'SHG_GROUP_PASS'
        ? Math.round((movie.shgGroupPriceInr || 100) * 100)
        : Math.round((movie.individualPriceInr || 10) * 100) || getServerPricePaise(orderType);
    const receipt = `rrf_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const gatewayOrder = await createGatewayOrder({
      amountPaise,
      receipt,
      notes: {
        userId: String(req.user._id),
        movieSlug: movie.slug,
        orderType,
      },
    });

    const orderDoc = await PaymentOrder.create({
      userId: req.user._id,
      movieId: movie._id,
      orderType,
      shgBookingId,
      amountPaise: gatewayOrder.amountPaise,
      currency: gatewayOrder.currency,
      providerMode: gatewayOrder.providerMode,
      razorpayOrderId: gatewayOrder.razorpayOrderId,
      status: 'CREATED',
    });

    return res.status(201).json({
      ok: true,
      order: {
        id: orderDoc._id,
        razorpayOrderId: orderDoc.razorpayOrderId,
        amountPaise: orderDoc.amountPaise,
        amountInr: orderDoc.amountPaise / 100,
        currency: orderDoc.currency,
        providerMode: orderDoc.providerMode,
        keyId: gatewayOrder.keyId,
        orderType: orderDoc.orderType,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/simulate-checkout', requireAuth, async (req, res, next) => {
  try {
    if (env.hasRealRazorpay || (env.isProd && !env.demoPreviewMode)) {
      return res.status(403).json({
        ok: false,
        message: 'Test simulator disabled when real Razorpay keys are active',
      });
    }

    const { razorpay_order_id, paymentMethod = 'upi' } = req.body || {};
    const order = await PaymentOrder.findOne({
      razorpayOrderId: razorpay_order_id,
      userId: req.user._id,
    });
    if (!order || order.providerMode !== 'simulator') {
      return res.status(404).json({ ok: false, message: 'Simulator order not found' });
    }

    const simPaymentId = `pay_sim_${crypto.randomBytes(6).toString('hex')}`;
    const signature = signCheckoutPayload({
      orderId: order.razorpayOrderId,
      paymentId: simPaymentId,
      providerMode: 'simulator',
    });

    const fulfilled = await fulfillPaidOrder({
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: simPaymentId,
      paymentMethod,
    });

    return res.json({
      ok: true,
      razorpay_order_id: order.razorpayOrderId,
      razorpay_payment_id: simPaymentId,
      razorpay_signature: signature,
      watchPass: fulfilled?.watchPass,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/verify', requireAuth, paymentRateLimiter, async (req, res, next) => {
  try {
    const {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
      paymentMethod = 'upi',
    } = req.body || {};

    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({
        ok: false,
        message: 'Missing payment verification fields',
      });
    }

    const order = await PaymentOrder.findOne({
      razorpayOrderId: orderId,
      userId: req.user._id,
    });

    if (!order) {
      return res.status(404).json({ ok: false, message: 'Payment order not found' });
    }

    const isValid = verifyCheckoutSignature({
      orderId,
      paymentId,
      signature,
      providerMode: order.providerMode,
    });

    if (!isValid) {
      order.status = 'FAILED';
      await order.save();
      return res.status(400).json({
        ok: false,
        message: 'Payment signature verification failed',
      });
    }

    const fulfilled = await fulfillPaidOrder({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      paymentMethod,
    });

    return res.json({
      ok: true,
      order: fulfilled.order,
      watchPass: fulfilled.watchPass,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/order-status/:orderId', requireAuth, async (req, res, next) => {
  try {
    const order = await PaymentOrder.findOne({
      razorpayOrderId: req.params.orderId,
      userId: req.user._id,
    }).lean();

    if (!order) {
      return res.status(404).json({ ok: false, message: 'Order not found' });
    }

    const watchPass = await WatchPass.findOne({ paymentOrderId: order._id }).lean();
    return res.json({
      ok: true,
      status: order.status,
      order,
      watchPass,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/my-passes', requireAuth, async (req, res, next) => {
  try {
    const passes = await WatchPass.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
    return res.json({ ok: true, passes });
  } catch (err) {
    return next(err);
  }
});

export default router;
