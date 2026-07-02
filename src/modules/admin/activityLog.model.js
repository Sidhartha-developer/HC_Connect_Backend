const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, required: true },
    actorModel: { type: String, enum: ['User', 'Vendor', 'AdminUser'], required: true },
    action: { type: String, required: true, maxlength: 200 },
    resource: { type: String, default: '' },
    resourceId: { type: String, default: '' },
    description: { type: String, default: '' },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

activityLogSchema.index({ actor: 1 });
activityLogSchema.index({ action: 1 });
// FIX H-3: Only ONE index on createdAt — the TTL index (ascending, required by MongoDB).
// Removed the conflicting createdAt: -1 index. Use createdAt:1 TTL index for sorting too,
// or rely on _id descending which is equivalent for time-based ordering.
activityLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 });

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
module.exports = ActivityLog;
