const mongoose = require('mongoose');
const { LEAD_STATUS, HEALTHCARE_CATEGORIES } = require('../../constants/enums');

const leadSchema = new mongoose.Schema(
  {
    // Who submitted
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // Guest fields (if not logged in)
    guestName: { type: String, default: '' },
    guestMobile: { type: String, default: '' },
    guestEmail: { type: String, default: '' },

    vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },
    category: { type: String, enum: Object.values(HEALTHCARE_CATEGORIES), required: true },
    requirement: {
      type: String,
      required: [true, 'Requirement description is required.'],
      maxlength: [2000, 'Requirement cannot exceed 2000 characters.'],
    },
    status: {
      type: String,
      enum: Object.values(LEAD_STATUS),
      default: LEAD_STATUS.NEW,
    },
    statusHistory: [
      {
        status: { type: String, enum: Object.values(LEAD_STATUS) },
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: mongoose.Schema.Types.ObjectId, refPath: 'statusHistory.byModel' },
        byModel: { type: String, enum: ['User', 'Vendor', 'AdminUser'] },
        note: { type: String, default: '' },
      },
    ],
    vendorNotes: { type: String, default: '' },
    adminNotes: { type: String, default: '' },
    // Track if vendor has been notified
    vendorNotified: { type: Boolean, default: false },
    // Source of lead
    source: {
      type: String,
      enum: ['website_enquiry', 'ai_assistant', 'direct', 'affiliate'],
      default: 'website_enquiry',
    },
    affiliateUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

leadSchema.index({ user: 1 });
leadSchema.index({ vendor: 1 });
leadSchema.index({ status: 1 });
leadSchema.index({ category: 1 });
leadSchema.index({ createdAt: -1 });

// FIX H-3: When no registered user, at least guestMobile must be provided
leadSchema.pre('validate', function (next) {
  if (!this.user && !this.guestMobile) {
    this.invalidate('guestMobile', 'Guest mobile number is required when submitting without an account.');
  }
  next();
});

const Lead = mongoose.model('Lead', leadSchema);
module.exports = Lead;
