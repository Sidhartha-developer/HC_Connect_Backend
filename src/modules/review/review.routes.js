const express = require('express');
const router = express.Router();
const ctrl = require('./review.controller');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const validate = require('../../middlewares/validate');
const { ROLES } = require('../../constants/enums');
const { createReviewSchema, vendorReplySchema, reviewQuerySchema } = require('./review.validators');

const adminRoles = [ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER];

router.get('/vendor/:vendorId', validate(reviewQuerySchema, 'query'), ctrl.getVendorReviews);
router.post('/', authenticate, authorize(ROLES.USER), validate(createReviewSchema), ctrl.createReview);
router.delete('/:id', authenticate, ctrl.deleteReview);
router.post('/:id/reply', authenticate, authorize(ROLES.VENDOR), validate(vendorReplySchema), ctrl.addVendorReply);
router.get('/', authenticate, authorize(...adminRoles), validate(reviewQuerySchema, 'query'), ctrl.getAllReviews);
router.patch('/:id/toggle-approval', authenticate, authorize(...adminRoles), ctrl.toggleApproval);

module.exports = router;
