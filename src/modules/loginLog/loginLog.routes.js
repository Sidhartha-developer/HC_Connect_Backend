const express = require('express');
const router = express.Router();
const LoginLog = require('./loginLog.model');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse, paginationMeta } = require('../../utils/apiResponse');
const { parsePagination } = require('../../utils/pagination');
const { ROLES } = require('../../constants/enums');

router.use(authenticate, authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN));

/** GET /api/login-logs */
router.get('/', asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const skip = (page - 1) * limit;
  const filter = {};
  if (req.query.success !== undefined) filter.success = req.query.success === 'true';
  if (req.query.ip) filter.ip = req.query.ip;

  const [logs, total] = await Promise.all([
    LoginLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    LoginLog.countDocuments(filter),
  ]);
  return ApiResponse.success(res, 'Login logs fetched.', { logs }, 200, paginationMeta({ total, page, limit }));
}));

module.exports = router;
