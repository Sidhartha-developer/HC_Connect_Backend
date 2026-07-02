const mongoose = require('mongoose');
const { NOTIFICATION_TYPE, NOTIFICATION_CHANNEL } = require('../../constants/enums');

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, required: true },
    recipientModel: { type: String, enum: ['User', 'Vendor', 'AdminUser'], required: true },
    type: { type: String, enum: Object.values(NOTIFICATION_TYPE), required: true },
    title: { type: String, required: true, maxlength: 200 },
    body: { type: String, required: true, maxlength: 1000 },
    data: { type: mongoose.Schema.Types.Mixed, default: {} }, // extra metadata (appointmentId, leadId…)
    channels: [{ type: String, enum: Object.values(NOTIFICATION_CHANNEL) }],
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
    // Delivery status per channel
    emailSent: { type: Boolean, default: false },
    smsSent: { type: Boolean, default: false },
    pushSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Filtered fetch: recipient + read status + time
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
// FIX L-5: Unfiltered fetch (all notifications for recipient, newest first)
notificationSchema.index({ recipient: 1, createdAt: -1 });
// TTL: auto-delete after 90 days
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

const Notification = mongoose.model('Notification', notificationSchema);
module.exports = Notification;
