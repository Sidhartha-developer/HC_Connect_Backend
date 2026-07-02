const mongoose = require('mongoose');

const affiliateSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    referralCode: { type: String, unique: true, uppercase: true },
    commissionPercent: { type: Number, default: 5, min: 0, max: 50 },
    status: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active' },
    totalReferrals: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
    pendingPayout: { type: Number, default: 0 },
    paidOut: { type: Number, default: 0 },
    bankDetails: {
      accountName: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      ifscCode: { type: String, default: '' },
      bankName: { type: String, default: '' },
    },
    payouts: [
      {
        amount: { type: Number, required: true },
        status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
        processedAt: { type: Date, default: null },
        reference: { type: String, default: '' },
        notes: { type: String, default: '' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
  },
  { timestamps: true }
);

affiliateSchema.index({ user: 1 });
affiliateSchema.index({ referralCode: 1 });
affiliateSchema.index({ status: 1 });

// Generate referral code on create
affiliateSchema.pre('save', function (next) {
  if (!this.isNew || this.referralCode) return next();
  const crypto = require('crypto');
  this.referralCode = crypto.randomBytes(4).toString('hex').toUpperCase();
  next();
});

const Affiliate = mongoose.model('Affiliate', affiliateSchema);
module.exports = Affiliate;
