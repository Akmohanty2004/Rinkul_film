import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';
import { PaymentOrder } from '../models/PaymentOrder.js';
import { WatchPass } from '../models/WatchPass.js';
import { ShgBooking } from '../models/ShgBooking.js';

const razorpayClient = env.hasRealRazorpay
  ? new Razorpay({
      key_id: env.razorpayKeyId,
      key_secret: env.razorpayKeySecret,
    })
  : null;

const PRICING_PAISE = {
  INDIVIDUAL_PPV: 1000, // ₹10
  SHG_GROUP_PASS: 10000, // ₹100
};

export function getServerPricePaise(orderType) {
  const amount = PRICING_PAISE[orderType];
  if (!amount) {
    throw new Error(`Unsupported orderType: ${orderType}`);
  }
  return amount;
}

export async function createGatewayOrder({ amountPaise, receipt, notes }) {
  if (razorpayClient) {
    try {
      const order = await razorpayClient.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        payment_capture: 1,
        notes,
      });
      return {
        providerMode: 'razorpay',
        razorpayOrderId: order.id,
        amountPaise: order.amount,
        currency: order.currency,
        keyId: env.razorpayKeyId,
      };
    } catch (err) {
      const gatewayError = new Error(
        err?.error?.description || err?.message || 'Unable to create Razorpay order'
      );
      gatewayError.statusCode = err?.statusCode && err.statusCode >= 400 && err.statusCode < 500 ? err.statusCode : 502;
      throw gatewayError;
    }
  }

  if (env.isProd && !env.demoPreviewMode) {
    throw new Error('Real Razorpay keys are required in live production');
  }

  const simOrderId = `order_sim_${crypto.randomBytes(6).toString('hex')}`;
  return {
    providerMode: 'simulator',
    razorpayOrderId: simOrderId,
    amountPaise,
    currency: 'INR',
    keyId: 'rzp_test_local_simulator',
  };
}

export function getCheckoutSigningSecret(providerMode) {
  return providerMode === 'razorpay'
    ? env.razorpayKeySecret
    : env.razorpayWebhookSecret;
}

export function signCheckoutPayload({ orderId, paymentId, providerMode }) {
  const secret = getCheckoutSigningSecret(providerMode);
  return crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

export function verifyCheckoutSignature({ orderId, paymentId, signature, providerMode }) {
  if (!orderId || !paymentId || !signature) return false;
  const expected = signCheckoutPayload({ orderId, paymentId, providerMode });
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyWebhookSignature(rawBody, signatureHeader) {
  if (!signatureHeader) return false;
  return Razorpay.validateWebhookSignature(
    rawBody,
    signatureHeader,
    env.razorpayWebhookSecret
  );
}

function generateTicketCode() {
  return `RRF-${crypto.randomInt(100000, 999999)}`;
}

export async function fulfillPaidOrder({
  razorpayOrderId,
  razorpayPaymentId,
  paymentMethod = 'upi',
  webhookEventId = null,
}) {
  const order = await PaymentOrder.findOne({ razorpayOrderId });
  if (!order) {
    return null;
  }

  if (webhookEventId && order.processedWebhookIds.includes(webhookEventId)) {
    const existingPass = await WatchPass.findOne({ paymentOrderId: order._id });
    return { order, watchPass: existingPass, alreadyProcessed: true };
  }

  const updateSet = {
    status: 'PAID',
    razorpayPaymentId: razorpayPaymentId || order.razorpayPaymentId,
    paymentMethod: paymentMethod || order.paymentMethod || 'upi',
    paidAt: order.paidAt || new Date(),
  };

  const updateQuery = webhookEventId
    ? { $set: updateSet, $addToSet: { processedWebhookIds: webhookEventId } }
    : { $set: updateSet };

  const updatedOrder = await PaymentOrder.findOneAndUpdate(
    { _id: order._id },
    updateQuery,
    { new: true }
  );

  if (updatedOrder.shgBookingId) {
    await ShgBooking.findByIdAndUpdate(updatedOrder.shgBookingId, {
      $set: {
        paymentStatus: 'PAID',
        paymentOrderId: updatedOrder._id,
        userId: updatedOrder.userId,
      },
    });
  }

  let watchPass = await WatchPass.findOne({ paymentOrderId: updatedOrder._id });
  if (!watchPass) {
    const unusedExpiresAt = new Date(
      Date.now() + env.unusedPassDays * 24 * 60 * 60 * 1000
    );
    try {
      watchPass = await WatchPass.create({
        userId: updatedOrder.userId,
        movieId: updatedOrder.movieId,
        paymentOrderId: updatedOrder._id,
        ticketCode: generateTicketCode(),
        passType: updatedOrder.orderType === 'SHG_GROUP_PASS' ? 'SHG_GROUP' : 'INDIVIDUAL',
        status: 'ACTIVE_UNUSED',
        unusedExpiresAt,
      });
    } catch (err) {
      if (err?.code === 11000) {
        watchPass = await WatchPass.findOne({ paymentOrderId: updatedOrder._id });
      } else {
        throw err;
      }
    }
  }

  return { order: updatedOrder, watchPass, alreadyProcessed: false };
}
