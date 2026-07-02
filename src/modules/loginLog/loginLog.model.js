const mongoose = require('mongoose');

const loginLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, required: true },
    actorModel: { type: String, enum: ['User', 'Vendor', 'AdminUser'], required: true },
    email: { type: String, default: '' },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    success: { type: Boolean, required: true },
    failureReason: { type: String, default: '' },
    country: { type: String, default: '' },
    city: { type: String, default: '' },
  },
  { timestamps: true }
);

// TTL: auto-delete after 90 days
loginLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });
loginLogSchema.index({ actor: 1, createdAt: -1 });
loginLogSchema.index({ ip: 1, createdAt: -1 });
loginLogSchema.index({ success: 1 });

const LoginLog = mongoose.model('LoginLog', loginLogSchema);
module.exports = LoginLog;
