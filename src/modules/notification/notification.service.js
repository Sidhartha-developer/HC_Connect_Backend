const Notification = require('./notification.model');
const { sendEmail } = require('../../utils/emailService');
const { parsePagination } = require('../../utils/pagination');
const logger = require('../../utils/logger');
const AppError = require('../../utils/AppError');
const { NOTIFICATION_CHANNEL } = require('../../constants/enums');
const { escapeHtml } = require('../../utils/sanitizeHtml');

// FIX M-3: Process broadcast in batches to avoid OOM
const BROADCAST_BATCH_SIZE = 500;

class NotificationService {
  async send({ recipientId, recipientModel, type, title, body, data = {}, channels = [NOTIFICATION_CHANNEL.IN_APP], recipientEmail }) {
    const notification = await Notification.create({
      recipient: recipientId,
      recipientModel,
      type,
      title,
      body,
      data,
      channels,
    });

    if (channels.includes(NOTIFICATION_CHANNEL.EMAIL) && recipientEmail) {
      sendEmail({
        to: recipientEmail,
        subject: `HC Connect – ${title}`,
        html: `<div style="font-family:sans-serif;max-width:480px">
                 <h3 style="color:#1a6fb5">${escapeHtml(title)}</h3>
                 <p>${escapeHtml(body)}</p>
               </div>`,
      })
        .then(() => Notification.findByIdAndUpdate(notification._id, { $set: { emailSent: true } }))
        .catch((err) => logger.error(`Notification email failed: ${err.message}`));
    }

    return notification;
  }

  async getMyNotifications({ recipientId, query }) {
    const { page, limit } = parsePagination(query);
    const skip = (page - 1) * limit;
    const filter = { recipient: recipientId };
    if (query.isRead !== undefined) filter.isRead = query.isRead === 'true';

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ recipient: recipientId, isRead: false }),
    ]);
    return { notifications, total, page, limit, unreadCount };
  }

  async markAsRead(notificationId, recipientId) {
    const notif = await Notification.findOneAndUpdate(
      { _id: notificationId, recipient: recipientId },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    );
    if (!notif) throw AppError.notFound('Notification not found.');
    return notif;
  }

  async markAllAsRead(recipientId) {
    await Notification.updateMany(
      { recipient: recipientId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    return { message: 'All notifications marked as read.' };
  }

  async deleteNotification(notificationId, recipientId) {
    await Notification.findOneAndDelete({ _id: notificationId, recipient: recipientId });
    return { message: 'Notification deleted.' };
  }

  /**
   * FIX M-3: Batched broadcast — never loads all recipients into memory at once.
   * Uses cursor-based pagination with skip/limit batches.
   */
  async broadcast({ recipientModel, type, title, body, data }) {
    const Model = recipientModel === 'Vendor'
      ? require('../vendor/vendor.model')
      : require('../user/user.model');

    const statusFilter = recipientModel === 'Vendor'
      ? { status: 'approved' }
      : { status: 'active' };

    let totalSent = 0;
    let skip = 0;
    let hasMore = true;
    const errors = [];

    while (hasMore) {
      const recipients = await Model
        .find(statusFilter)
        .select('_id')
        .skip(skip)
        .limit(BROADCAST_BATCH_SIZE)
        .lean();

      if (recipients.length === 0) {
        hasMore = false;
        break;
      }

      const docs = recipients.map((r) => ({
        recipient: r._id,
        recipientModel,
        type,
        title,
        body,
        data,
        channels: [NOTIFICATION_CHANNEL.IN_APP],
      }));

      try {
        const result = await Notification.insertMany(docs, { ordered: false });
        totalSent += result.length;
      } catch (err) {
        // ordered:false — collect partial write errors but continue
        if (err.writeErrors) {
          errors.push(...err.writeErrors.map((e) => e.errmsg));
          totalSent += (err.insertedDocs || []).length;
        } else {
          logger.error(`Broadcast batch failed at skip=${skip}: ${err.message}`);
        }
      }

      skip += BROADCAST_BATCH_SIZE;
      if (recipients.length < BROADCAST_BATCH_SIZE) hasMore = false;
    }

    if (errors.length > 0) {
      logger.warn(`Broadcast completed with ${errors.length} insert errors.`);
    }

    return { sent: totalSent, errors: errors.length };
  }
}

module.exports = new NotificationService();
