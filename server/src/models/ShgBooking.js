import mongoose from 'mongoose';

const shgBookingSchema = new mongoose.Schema(
  {
    groupName: { type: String, required: true, trim: true },
    village: { type: String, required: true, trim: true },
    block: { type: String, trim: true, default: '' },
    district: { type: String, required: true, trim: true, index: true },
    leaderName: { type: String, trim: true, default: '' },
    mobile: { type: String, trim: true, default: '' },
    womenCount: { type: Number, default: 12, min: 1 },
    showDate: { type: String, default: '' },
    venue: {
      type: String,
      enum: ['Gaon School', 'Panchayat Ghar', 'Mandir Prangan', 'Home', 'Community Hall'],
      default: 'Panchayat Ghar',
    },
    isShowcase: { type: Boolean, default: false, index: true },
    seatsAvailable: { type: Number, default: 15 },
    scheduleText: { type: String, default: '' },
    statusTag: {
      type: String,
      enum: ['OPEN', 'FILLING_FAST', 'BOOKED'],
      default: 'OPEN',
    },
    paymentStatus: {
      type: String,
      enum: ['SHOWCASE', 'PENDING', 'PAID'],
      default: 'PENDING',
    },
    paymentOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PaymentOrder',
      default: null,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

export const ShgBooking =
  mongoose.models.ShgBooking || mongoose.model('ShgBooking', shgBookingSchema);
