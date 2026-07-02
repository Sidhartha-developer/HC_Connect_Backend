const express = require('express');
const router = express.Router();
const Affiliate = require('./affiliate.model');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse, paginationMeta } = require('../../utils/apiResponse');
const AppError = require('../../utils/AppError');
const { parsePagination } = require('../../utils/pagination');
const { ROLES } = require('../../constants/enums');

const adminRoles = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER];

/** POST /api/affiliates/apply — user applies to be affiliate */
router.post('/apply', authenticate, authorize(ROLES.USER),
  asyncHandler(async (req, res) => {
    const existing = await Affiliate.findOne({ user: req.user._id });
    if (existing) throw AppError.conflict('You have already applied for the affiliate program.');
    const affiliate = await Affiliate.create({ user: req.user._id });
    return ApiResponse.created(res, 'Affiliate application submitted. Pending admin approval.', { affiliate });
  }));

/** GET /api/affiliates/me — user views own affiliate account */
router.get('/me', authenticate, authorize(ROLES.USER),
  asyncHandler(async (req, res) => {
    const affiliate = await Affiliate.findOne({ user: req.user._id }).lean();
    if (!affiliate) throw AppError.notFound('Affiliate account not found.');
    return ApiResponse.success(res, 'Affiliate account fetched.', { affiliate });
  }));

/** GET /api/affiliates — admin list */
router.get('/', authenticate, authorize(...adminRoles),
  asyncHandler(async (req, res) => {
    const { page, limit } = parsePagination(req.query);
    const skip = (page - 1) * limit;
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const [affiliates, total] = await Promise.all([
      Affiliate.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
        .populate('user', 'fullName email mobile').lean(),
      Affiliate.countDocuments(filter),
    ]);
    return ApiResponse.success(res, 'Affiliates fetched.', { affiliates }, 200, paginationMeta({ total, page, limit }));
  }));

/** PATCH /api/affiliates/:id/approve — admin approves */
router.patch('/:id/approve', authenticate, authorize(...adminRoles),
  asyncHandler(async (req, res) => {
    const { approved, commissionPercent } = req.body;
    const affiliate = await Affiliate.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: approved ? 'active' : 'suspended',
          approvedBy: req.user._id,
          ...(commissionPercent !== undefined && { commissionPercent }),
        },
      },
      { new: true, runValidators: true, context: 'query' }
    );
    if (!affiliate) throw AppError.notFound('Affiliate not found.');
    return ApiResponse.success(res, `Affiliate ${approved ? 'approved' : 'rejected'}.`, { affiliate });
  }));

/** POST /api/affiliates/:id/payout — admin processes payout */
router.post('/:id/payout', authenticate, authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const { amount, reference, notes } = req.body;
    if (!amount || amount <= 0) throw AppError.badRequest('Valid payout amount is required.');
    const affiliate = await Affiliate.findById(req.params.id);
    if (!affiliate) throw AppError.notFound('Affiliate not found.');
    if (amount > affiliate.pendingPayout) throw AppError.badRequest('Payout exceeds pending balance.');

    affiliate.payouts.push({ amount, status: 'paid', processedAt: new Date(), reference: reference || '', notes: notes || '' });
    affiliate.pendingPayout -= amount;
    affiliate.paidOut += amount;
    await affiliate.save();
    return ApiResponse.success(res, 'Payout processed.', { affiliate });
  }));

module.exports = router;
