const ticketService = require('./ticket.service');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse, paginationMeta } = require('../../utils/apiResponse');
const MESSAGES = require('../../constants/messages');

const createTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.createTicket({
    userId: req.user._id.toString(),
    role: req.userRole,
    ...req.body,
  });
  return ApiResponse.created(res, MESSAGES.TICKET_CREATED, { ticket });
});

const getMyTickets = asyncHandler(async (req, res) => {
  const { tickets, total, page, limit } = await ticketService.getMyTickets({
    userId: req.user._id.toString(),
    query: req.query,
  });
  return ApiResponse.success(res, MESSAGES.TICKETS_FETCHED, { tickets }, 200,
    paginationMeta({ total, page, limit }));
});

const getTicketById = asyncHandler(async (req, res) => {
  const ticket = await ticketService.getTicketById(
    req.params.id, req.user._id.toString(), req.userRole,
  );
  return ApiResponse.success(res, MESSAGES.TICKET_FETCHED, { ticket });
});

const replyToTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.replyToTicket(
    req.params.id, req.body, req.user._id.toString(), req.userRole,
  );
  return ApiResponse.success(res, 'Reply sent.', { ticket });
});

const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.updateTicket(req.params.id, req.body);
  return ApiResponse.success(res, MESSAGES.TICKET_UPDATED, { ticket });
});

const getAllTickets = asyncHandler(async (req, res) => {
  const { tickets, total, page, limit } = await ticketService.getAllTickets({ query: req.query });
  return ApiResponse.success(res, MESSAGES.TICKETS_FETCHED, { tickets }, 200,
    paginationMeta({ total, page, limit }));
});

module.exports = { createTicket, getMyTickets, getTicketById, replyToTicket, updateTicket, getAllTickets };
