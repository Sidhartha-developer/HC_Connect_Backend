// notification.controller.js
const notificationService = require('./notification.service');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse, paginationMeta } = require('../../utils/apiResponse');
const MESSAGES = require('../../constants/messages');

const getMyNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.getMyNotifications({
    recipientId: req.user._id,
    query: req.query,
  });
  return ApiResponse.success(res, MESSAGES.NOTIFICATIONS_FETCHED, {
    notifications: result.notifications,
    unreadCount: result.unreadCount,
  }, 200, paginationMeta({ total: result.total, page: result.page, limit: result.limit }));
});

const markAsRead = asyncHandler(async (req, res) => {
  const notif = await notificationService.markAsRead(req.params.id, req.user._id);
  return ApiResponse.success(res, MESSAGES.NOTIFICATION_MARKED_READ, { notification: notif });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user._id);
  return ApiResponse.success(res, result.message);
});

const deleteNotification = asyncHandler(async (req, res) => {
  await notificationService.deleteNotification(req.params.id, req.user._id);
  return ApiResponse.success(res, 'Notification deleted.');
});

const broadcast = asyncHandler(async (req, res) => {
  const { recipientModel, type, title, body, data } = req.body;
  const result = await notificationService.broadcast({ recipientModel, type, title, body, data: data || {} });
  return ApiResponse.success(res, `Broadcast sent to ${result.sent} recipients.`, result);
});

module.exports = { getMyNotifications, markAsRead, markAllAsRead, deleteNotification, broadcast };
