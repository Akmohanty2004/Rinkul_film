import mongoose from 'mongoose';

const watchPassSchema = new mongoose.Schema(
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
    paymentOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PaymentOrder',
      required: true,
      unique: true,
    },
    ticketCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    passType: {
      type: String,
      enum: ['INDIVIDUAL', 'SHG_GROUP'],
      default: 'INDIVIDUAL',
    },
    status: {
      type: String,
      enum: ['ACTIVE_UNUSED', 'IN_PROGRESS', 'CONSUMED', 'EXPIRED', 'REVOKED'],
      default: 'ACTIVE_UNUSED',
      index: true,
    },
    unusedExpiresAt: {
      type: Date,
      required: true,
    },
    activatedAt: {
      type: Date,
      default: null,
    },
    watchWindowExpiresAt: {
      type: Date,
      default: null,
    },
    activeSessionId: {
      type: String,
      default: null,
    },
    lastPositionSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxWatchedPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    consumedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

watchPassSchema.index({ userId: 1, movieId: 1, status: 1 });

export const WatchPass =
  mongoose.models.WatchPass || mongoose.model('WatchPass', watchPassSchema);
