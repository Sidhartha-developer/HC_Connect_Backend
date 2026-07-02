const express = require('express');
const router = express.Router();
const ctrl = require('./admin.controller');
const { authenticate, authorize } = require('../../middlewares/authenticate');
const validate = require('../../middlewares/validate');
const { logActivity } = require('../../middlewares/activityLogger');
const { ROLES } = require('../../constants/enums');
const {
  createAdminUserSchema,
  updateAdminUserSchema,
  broadcastSchema,
  approvePendingChangesSchema,
  crmRecordSchema,
  crmNoteSchema,
} = require('./admin.validators');

router.use(authenticate);

const superAndAdmin = [ROLES.SUPER_ADMIN, ROLES.ADMIN];
const allAdmin = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MANAGER, ROLES.SALES, ROLES.SUPPORT];

// ─── Admin User Management ────────────────────────────────
router.get('/users', authorize(...superAndAdmin), ctrl.getAllAdminUsers);

// FIX C-6: validate createAdminUserSchema
router.post(
  '/users',
  authorize(...superAndAdmin),
  validate(createAdminUserSchema),
  logActivity('admin.user.create'),
  ctrl.createAdminUser
);

// FIX M-5: updateAdminUserSchema whitelists allowed fields
router.put(
  '/users/:id',
  authorize(...superAndAdmin),
  validate(updateAdminUserSchema),
  logActivity('admin.user.update'),
  ctrl.updateAdminUser
);

router.delete(
  '/users/:id',
  authorize(ROLES.SUPER_ADMIN),
  logActivity('admin.user.delete'),
  ctrl.deleteAdminUser
);

// ─── Vendor pending-changes — FIX H-2 ─────────────────────
router.patch(
  '/vendors/:id/pending-changes',
  authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN, ROLES.MANAGER),
  validate(approvePendingChangesSchema),
  logActivity('vendor.pending-changes.review'),
  ctrl.approvePendingChanges
);

// ─── CRM ─────────────────────────────────────────────────
router.get('/crm', authorize(...allAdmin), ctrl.getCRMRecords);
router.post('/crm', authorize(...allAdmin), validate(crmRecordSchema), ctrl.createCRMRecord);
router.put('/crm/:id', authorize(...allAdmin), validate(crmRecordSchema), ctrl.updateCRMRecord);
router.post('/crm/:id/note', authorize(...allAdmin), validate(crmNoteSchema), ctrl.addCRMNote);
router.get('/crm/follow-ups', authorize(...allAdmin), ctrl.getFollowUps);

// ─── Logs ─────────────────────────────────────────────────
router.get('/logs/activity', authorize(...superAndAdmin), ctrl.getActivityLogs);

// ─── Broadcast notifications — FIX C-5 ───────────────────
router.post(
  '/broadcast',
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN),
  validate(broadcastSchema),
  ctrl.broadcast
);

module.exports = router;
