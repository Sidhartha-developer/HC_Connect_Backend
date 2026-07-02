const mongoose = require('mongoose');
const { SUBSCRIPTION_PLANS, SUBSCRIPTION_STATUS } = require('../../constants/enums');

const planFeaturesSchema = new mongoose.Schema(
  {
    leadLimit: { type: Number, default: 20 },
    profileVisibility: { type: Boolean, default: true },
    featuredPlacement: { type: Boolean, default: false },
    marketingVisibility: { type: Boolean, default: false },
    prioritySupport: { type: Boolean, default: false },
    analyticsAccess: { type: Boolean, default: false },
    maxGalleryImages: { type: Number, default: 5 },
  },
  { _id: false }
);

const subscriptionSchema = new mongoose.Schema(
  {
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    plan: { type: String, enum: Object.values(SUBSCRIPTION_PLANS), required: true },
    status: { type: String, enum: Object.values(SUBSCRIPTION_STATUS), default: SUBSCRIPTION_STATUS.ACTIVE },
    features: planFeaturesSchema,
    price: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    billingCycle: { type: String, enum: ['monthly', 'quarterly', 'yearly'], default: 'monthly' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    autoRenew: { type: Boolean, default: false },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', default: null },
    cancelledAt: { type: Date, default: null },
    cancelReason: { type: String, default: '' },
    // History of plan changes
    history: [
      {
        plan: String,
        startDate: Date,
        endDate: Date,
        price: Number,
        changedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

subscriptionSchema.index({ vendor: 1, status: 1 });
subscriptionSchema.index({ endDate: 1 });
// FIX H-4: Unique constraint — only one ACTIVE subscription per vendor at DB level.
// partialFilterExpression scopes uniqueness to active records only.
subscriptionSchema.index(
  { vendor: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'active' },
    name: 'vendor_active_subscription_unique',
  }
);

const Subscription = mongoose.model('Subscription', subscriptionSchema);
module.exports = Subscription;
