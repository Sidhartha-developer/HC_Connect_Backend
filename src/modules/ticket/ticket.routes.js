const express = require('express');
const router = express.Router();
const ctrl = require('./ticket.controller');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const validate = require('../../middlewares/validate');
const { ROLES } = require('../../constants/enums');
const { createTicketSchema, replySchema, updateTicketSchema, ticketQuerySchema } = require('./ticket.validators');

const adminRoles = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.SUPPORT];

/** POST /api/tickets — raise ticket (user or vendor) */
router.post('/', authenticate, authorize(ROLES.USER, ROLES.VENDOR), validate(createTicketSchema), ctrl.createTicket);

/** GET /api/tickets/my */
router.get('/my', authenticate, authorize(ROLES.USER, ROLES.VENDOR), validate(ticketQuerySchema, 'query'), ctrl.getMyTickets);

/** GET /api/tickets — admin list */
router.get('/', authenticate, authorize(...adminRoles), validate(ticketQuerySchema, 'query'), ctrl.getAllTickets);

/** GET /api/tickets/:id */
router.get('/:id', authenticate, ctrl.getTicketById);

/** POST /api/tickets/:id/reply */
router.post('/:id/reply', authenticate, validate(replySchema), ctrl.replyToTicket);

/** PATCH /api/tickets/:id — admin update (status, priority, assign) */
router.patch('/:id', authenticate, authorize(...adminRoles), validate(updateTicketSchema), ctrl.updateTicket);

module.exports = router;
