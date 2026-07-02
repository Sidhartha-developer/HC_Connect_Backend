const express = require('express');
const router = express.Router();
const Settings = require('./settings.model');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const asyncHandler = require('../../utils/asyncHandler');
const { ApiResponse } = require('../../utils/apiResponse');
const { ROLES } = require('../../constants/enums');

const superAndAdmin = [ROLES.SUPER_ADMIN, ROLES.ADMIN];

/** GET /api/settings — admin view */
router.get('/', authenticate, authorize(...superAndAdmin, ROLES.MANAGER),
  asyncHandler(async (req, res) => {
    const settings = await Settings.findById('platform').lean();
    return ApiResponse.success(res, 'Settings fetched.', { settings: settings || {} });
  }));

/** PATCH /api/settings — admin update (partial) */
router.patch('/', authenticate, authorize(...superAndAdmin),
  asyncHandler(async (req, res) => {
    // Never expose payment credentials through this endpoint
    const { payment, ...safeBody } = req.body;
    const updatePayload = { ...safeBody, updatedBy: req.user._id };

    // Payment key updates allowed only for super admin
    if (payment && req.userRole === ROLES.SUPER_ADMIN) {
      updatePayload.payment = payment;
    }

    const settings = await Settings.findOneAndUpdate(
      { _id: 'platform' },
      { $set: updatePayload },
      { new: true, upsert: true, runValidators: true, context: 'query' }
    );
    return ApiResponse.success(res, 'Settings updated.', { settings });
  }));

module.exports = router;
