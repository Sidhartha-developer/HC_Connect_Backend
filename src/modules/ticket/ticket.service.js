const Ticket = require('./ticket.model');
const { parsePagination, parseSort } = require('../../utils/pagination');
const AppError = require('../../utils/AppError');
const MESSAGES = require('../../constants/messages');
const { TICKET_STATUS, ROLES } = require('../../constants/enums');

const SORT_WHITELIST = { createdAt: 1, updatedAt: 1, priority: 1, status: 1 };

const resolveRaisedByModel = (role) =>
  role === ROLES.VENDOR ? 'Vendor' : 'User';

class TicketService {
  async createTicket({ userId, role, subject, description, category, priority }) {
    const ticket = await Ticket.create({
      raisedBy: userId,
      raisedByModel: resolveRaisedByModel(role),
      subject, description, category, priority,
      messages: [{ sender: userId, senderModel: resolveRaisedByModel(role), message: description }],
    });
    return ticket;
  }

  async getMyTickets({ userId, query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const skip = (page - 1) * limit;
    const filter = { raisedBy: userId };
    if (query.status) filter.status = query.status;

    const [tickets, total] = await Promise.all([
      Ticket.find(filter).sort(sort).skip(skip).limit(limit)
        .select('-messages').lean(),
      Ticket.countDocuments(filter),
    ]);
    return { tickets, total, page, limit };
  }

  async getTicketById(ticketId, requesterId, requesterRole) {
    const ticket = await Ticket.findById(ticketId)
      .populate('assignedTo', 'fullName email');
    if (!ticket) throw AppError.notFound(MESSAGES.TICKET_NOT_FOUND);

    const isAdmin = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.SUPPORT].includes(requesterRole);
    if (!isAdmin && ticket.raisedBy.toString() !== requesterId) {
      throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);
    }
    return ticket;
  }

  async replyToTicket(ticketId, { message }, senderId, senderRole) {
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) throw AppError.notFound(MESSAGES.TICKET_NOT_FOUND);

    const isAdmin = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.SUPPORT].includes(senderRole);
    if (!isAdmin && ticket.raisedBy.toString() !== senderId) {
      throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);
    }

    const senderModel = isAdmin ? 'AdminUser' : resolveRaisedByModel(senderRole);
    ticket.messages.push({ sender: senderId, senderModel, message });

    // Auto reopen if user replies on closed ticket
    if (!isAdmin && ticket.status === TICKET_STATUS.CLOSED) {
      ticket.status = TICKET_STATUS.OPEN;
    }
    if (isAdmin && ticket.status === TICKET_STATUS.OPEN) {
      ticket.status = TICKET_STATUS.IN_PROGRESS;
    }

    await ticket.save();
    return ticket;
  }

  async updateTicket(ticketId, data) {
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) throw AppError.notFound(MESSAGES.TICKET_NOT_FOUND);

    if (data.status === TICKET_STATUS.RESOLVED) data.resolvedAt = new Date();
    if (data.status === TICKET_STATUS.CLOSED) data.closedAt = new Date();

    Object.assign(ticket, data);
    await ticket.save();
    return ticket;
  }

  async getAllTickets({ query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const skip = (page - 1) * limit;
    const filter = {};
    if (query.status) filter.status = query.status;
    if (query.priority) filter.priority = query.priority;

    const [tickets, total] = await Promise.all([
      Ticket.find(filter).sort(sort).skip(skip).limit(limit)
        .select('-messages')
        .populate('assignedTo', 'fullName').lean(),
      Ticket.countDocuments(filter),
    ]);
    return { tickets, total, page, limit };
  }
}

module.exports = new TicketService();
