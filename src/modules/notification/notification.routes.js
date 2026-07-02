const express = require('express');
const Joi = require('joi');
const router = express.Router();
const ctrl = require('./notification.controller');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const validate = require('../../middlewares/validate');
const { ROLES, NOTIFICATION_TYPE } = require('../../constants/enums');

const notificationQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  isRead: Joi.boolean(),
});

const broadcastSchema = Joi.object({
  recipientModel: Joi.string().valid('User', 'Vendor').required(),
  type: Joi.string().valid(...Object.values(NOTIFICATION_TYPE)).required(),
  title: Joi.string().trim().min(2).max(200).required(),
  body: Joi.string().trim().min(2).max(1000).required(),
  data: Joi.object().default({}),
});

router.use(authenticate);

router.post('/broadcast', authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN), validate(broadcastSchema), ctrl.broadcast);
router.get('/', validate(notificationQuerySchema, 'query'), ctrl.getMyNotifications);
router.patch('/read-all', ctrl.markAllAsRead);
router.patch('/:id/read', ctrl.markAsRead);
router.delete('/:id', ctrl.deleteNotification);

module.exports = router;
