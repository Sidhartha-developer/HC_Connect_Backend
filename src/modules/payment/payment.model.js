const mongoose = require('mongoose');
const { PAYMENT_STATUS, PAYMENT_TYPE } = require('../../constants/enums');

const paymentSchema = new mongoose.Schema(
  {
    paidBy: { type: mongoose.Schema.Types.ObjectId, required: true },
    paidByModel: { type: String, enum: ['User', 'Vendor'], required: true },
    type: { type: String, enum: Object.values(PAYMENT_TYPE), required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.PENDING },
    gateway: { type: String, enum: ['razorpay', 'stripe', 'manual', 'offline'], default: 'razorpay' },
    gatewayOrderId: { type: String, default: '' },
    gatewayPaymentId: { type: String, default: '' },
    gatewaySignature: { type: String, select: false, default: '' }, // never expose signature
    gatewayResponse: { type: mongoose.Schema.Types.Mixed, select: false, default: {} },
    subscription: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription', default: null },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', default: null },
    refundAmount: { type: Number, default: 0 },
    refundedAt: { type: Date, default: null },
    refundReason: { type: String, default: '' },
    refundGatewayId: { type: String, default: '' },
    invoiceNumber: { type: String, default: '', index: true },
    description: { type: String, default: '' },
    commissionAmount: { type: Number, default: 0 },
    commissionPaid: { type: Boolean, default: false },
  },
  { timestamps: true }
);

paymentSchema.index({ paidBy: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ type: 1 });
paymentSchema.index({ createdAt: -1 });
paymentSchema.index({ gatewayOrderId: 1 }, { sparse: true });
paymentSchema.index({ gatewayPaymentId: 1 }, { sparse: true });

// FIX C-9: Atomic counter for invoice numbers — no race condition
paymentSchema.pre('save', async function (next) {
  if (!this.isNew || this.invoiceNumber) return next();
  try {
    const Counter = mongoose.model('Counter');
    const counter = await Counter.findOneAndUpdate(
      { _id: 'invoice' },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    const year = new Date().getFullYear();
    this.invoiceNumber = `INV-${year}-${String(counter.seq).padStart(6, '0')}`;
  } catch (err) {
    return next(err);
  }
  next();
});

const Payment = mongoose.model('Payment', paymentSchema);
module.exports = Payment;
