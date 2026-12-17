import { Router } from 'express';
import {
  fulfillPaidOrder,
  verifyWebhookSignature,
} from '../services/razorpayService.js';

const router = Router();

router.post('/razorpay', async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = Buffer.isBuffer(req.body)
      ? req.body.toString('utf8')
      : Buffer.isBuffer(req.rawBody)
        ? req.rawBody.toString('utf8')
        : typeof req.body === 'string'
          ? req.body
          : '';

    if (!rawBody || !verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ ok: false, message: 'Invalid webhook signature' });
    }

    const event = JSON.parse(rawBody);
    const eventName = event?.event;

    if (eventName === 'order.paid' || eventName === 'payment.captured') {
      const paymentEntity = event?.payload?.payment?.entity;
      const orderEntity = event?.payload?.order?.entity;
      const razorpayOrderId = orderEntity?.id || paymentEntity?.order_id;
      const razorpayPaymentId = paymentEntity?.id;
      const paymentMethod = paymentEntity?.method || 'upi';
      const webhookEventId =
        req.headers['x-razorpay-event-id'] ||
        `${eventName}:${razorpayOrderId}:${razorpayPaymentId}`;

      if (razorpayOrderId) {
        await fulfillPaidOrder({
          razorpayOrderId,
          razorpayPaymentId,
          paymentMethod,
          webhookEventId: String(webhookEventId),
        });
      }
    }

    return res.status(200).json({ status: 'ok' });
  } catch (err) {
    return next(err);
  }
});

export default router;
