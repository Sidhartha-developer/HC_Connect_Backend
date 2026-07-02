const mongoose = require('mongoose');

// Single-document settings store — use findOneAndUpdate with upsert
const settingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'platform' },
    website: {
      siteName: { type: String, default: 'HC Connect' },
      siteTagline: { type: String, default: 'Your Trusted Healthcare Marketplace' },
      supportEmail: { type: String, default: '' },
      supportPhone: { type: String, default: '' },
      maintenanceMode: { type: Boolean, default: false },
    },
    payment: {
      razorpayKeyId: { type: String, default: '' },
      currency: { type: String, default: 'INR' },
      consultationCommissionPercent: { type: Number, default: 10, min: 0, max: 100 },
    },
    email: {
      smtpHost: { type: String, default: '' },
      smtpPort: { type: Number, default: 587 },
      fromName: { type: String, default: 'HC Connect' },
      fromAddress: { type: String, default: '' },
    },
    sms: {
      provider: { type: String, default: '' },
      senderId: { type: String, default: 'HCCON' },
    },
    lead: {
      autoAssignEnabled: { type: Boolean, default: false },
      leadExpiryDays: { type: Number, default: 30 },
    },
    subscription: {
      trialDays: { type: Number, default: 0 },
    },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
  },
  { timestamps: true, _id: false }
);

const Settings = mongoose.model('Settings', settingsSchema);
module.exports = Settings;
