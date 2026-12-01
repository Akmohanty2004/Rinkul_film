import mongoose from 'mongoose';

const paymentOrderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    movieId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: true,
    },
    orderType: {
      type: String,
      enum: ['INDIVIDUAL_PPV', 'SHG_GROUP_PASS'],
      required: true,
    },
    shgBookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShgBooking',
      default: null,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 100,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    providerMode: {
      type: String,
      enum: ['razorpay', 'simulator'],
      required: true,
    },
    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      sparse: true,
      unique: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['CREATED', 'PAID', 'FAILED'],
      default: 'CREATED',
      index: true,
    },
    paymentMethod: {
      type: String,
      default: 'upi',
    },
    processedWebhookIds: {
      type: [String],
      default: [],
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export const PaymentOrder =
  mongoose.models.PaymentOrder || mongoose.model('PaymentOrder', paymentOrderSchema);
