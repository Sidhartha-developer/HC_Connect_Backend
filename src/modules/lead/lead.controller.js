// lead.controller.js
const leadService = require('./lead.service');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse, paginationMeta } = require('../../utils/apiResponse');
const MESSAGES = require('../../constants/messages');
const { ROLES } = require('../../constants/enums');

const createLead = asyncHandler(async (req, res) => {
  const isGuest = !req.user;
  const lead = await leadService.createLead({ body: req.body, userId: req.user?._id, isGuest });
  return ApiResponse.created(res, MESSAGES.LEAD_CREATED, { lead });
});

const getMyLeads = asyncHandler(async (req, res) => {
  const { leads, total, page, limit } = await leadService.getMyLeads({
    userId: req.user._id.toString(), role: req.userRole, query: req.query,
  });
  return ApiResponse.success(res, MESSAGES.LEADS_FETCHED, { leads }, 200, paginationMeta({ total, page, limit }));
});

const getLeadById = asyncHandler(async (req, res) => {
  const lead = await leadService.getLeadById(req.params.id, req.user._id.toString(), req.userRole);
  return ApiResponse.success(res, MESSAGES.LEAD_FETCHED, { lead });
});

const updateLeadStatus = asyncHandler(async (req, res) => {
  const lead = await leadService.updateLeadStatus(
    req.params.id, req.body, req.user._id.toString(), req.userRole,
  );
  return ApiResponse.success(res, MESSAGES.LEAD_UPDATED, { lead });
});

const assignLead = asyncHandler(async (req, res) => {
  const lead = await leadService.assignLead(req.params.id, req.body.vendorId, req.user._id);
  return ApiResponse.success(res, MESSAGES.LEAD_ASSIGNED, { lead });
});

const getAllLeads = asyncHandler(async (req, res) => {
  const { leads, total, page, limit } = await leadService.getAllLeads({ query: req.query });
  return ApiResponse.success(res, MESSAGES.LEADS_FETCHED, { leads }, 200, paginationMeta({ total, page, limit }));
});

module.exports = { createLead, getMyLeads, getLeadById, updateLeadStatus, assignLead, getAllLeads };
