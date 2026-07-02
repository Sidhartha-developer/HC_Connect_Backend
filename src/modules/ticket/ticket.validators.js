const { joiStripHtml } = require('../../utils/sanitizeHtml');
const Joi = require('joi');
const { TICKET_STATUS, TICKET_PRIORITY } = require('../../constants/enums');

const createTicketSchema = Joi.object({
  subject: Joi.string().trim().min(5).max(200).required(),
  description: Joi.string().trim().min(10).max(3000).custom(joiStripHtml).required(),
  category: Joi.string().valid('billing', 'technical', 'appointment', 'account', 'vendor', 'other').default('other'),
  priority: Joi.string().valid(...Object.values(TICKET_PRIORITY)).default(TICKET_PRIORITY.MEDIUM),
});

const replySchema = Joi.object({
  message: Joi.string().trim().min(1).max(3000).custom(joiStripHtml).required(),
});

const updateTicketSchema = Joi.object({
  status: Joi.string().valid(...Object.values(TICKET_STATUS)),
  priority: Joi.string().valid(...Object.values(TICKET_PRIORITY)),
  assignedTo: Joi.string().hex().length(24).allow(null),
});

const ticketQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  status: Joi.string().valid(...Object.values(TICKET_STATUS)),
  priority: Joi.string().valid(...Object.values(TICKET_PRIORITY)),
  sort: Joi.string().default('-createdAt'),
});

module.exports = { createTicketSchema, replySchema, updateTicketSchema, ticketQuerySchema };
