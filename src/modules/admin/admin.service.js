const AdminUser = require('./adminUser.model');
const { CRMRecord } = require('./crm.model');
const ActivityLog = require('./activityLog.model');
const { parsePagination, parseSort } = require('../../utils/pagination');
const { escapeRegex } = require('../../utils/helpers');
const AppError = require('../../utils/AppError');
const { ROLES } = require('../../constants/enums');
const logger = require('../../utils/logger');

const SORT_WHITELIST = { createdAt: 1, fullName: 1, role: 1, status: 1 };

class AdminService {
  // ─── Admin User Management ────────────────────────────────
  async createAdminUser({ fullName, email, mobile, password, role, permissions }, creatorId) {
    const existing = await AdminUser.findOne({ email: email.toLowerCase() });
    if (existing) throw AppError.conflict('Admin user with this email already exists.');

    const admin = await AdminUser.create({
      fullName, email, mobile, password, role,
      permissions: permissions || {},
      createdBy: creatorId,
    });
    return admin;
  }

  async getAllAdminUsers({ query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const skip = (page - 1) * limit;
    const filter = {};
    if (query.role) filter.role = query.role;
    if (query.status) filter.status = query.status;

    const [admins, total] = await Promise.all([
      AdminUser.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      AdminUser.countDocuments(filter),
    ]);
    return { admins, total, page, limit };
  }

  async updateAdminUser(adminId, data) {
    // FIX M-5: Only allow safe fields — no role escalation through update
    const allowedFields = ['fullName', 'mobile', 'status', 'permissions'];
    const safeData = allowedFields.reduce((acc, key) => {
      if (key in data) acc[key] = data[key];
      return acc;
    }, {});
    const admin = await AdminUser.findByIdAndUpdate(
      adminId,
      { $set: safeData },
      { new: true, runValidators: true }
    );
    if (!admin) throw AppError.notFound('Admin user not found.');
    return admin;
  }

  async deleteAdminUser(adminId, requesterId) {
    if (adminId === requesterId) throw AppError.badRequest('Cannot delete your own account.');
    const admin = await AdminUser.findByIdAndDelete(adminId);
    if (!admin) throw AppError.notFound('Admin user not found.');
    return { message: 'Admin user deleted.' };
  }

  // ─── CRM ─────────────────────────────────────────────────
  async createCRMRecord(data, adminId) {
    return CRMRecord.create({ ...data, assignedTo: adminId });
  }

  async getCRMRecords({ query, adminId, role }) {
    const { page, limit } = parsePagination(query);
    const skip = (page - 1) * limit;
    const filter = {};
    // Sales role sees only their own records; managers/admins see all
    if (role === ROLES.SALES) filter.assignedTo = adminId;
    if (query.stage) filter.stage = query.stage;
    if (query.contactType) filter.contactType = query.contactType;

    const [records, total] = await Promise.all([
      CRMRecord.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('assignedTo', 'fullName email')
        .lean(),
      CRMRecord.countDocuments(filter),
    ]);
    return { records, total, page, limit };
  }

  async updateCRMRecord(recordId, data) {
    const record = await CRMRecord.findByIdAndUpdate(recordId, { $set: data }, { new: true, runValidators: true, context: 'query' });
    if (!record) throw AppError.notFound('CRM record not found.');
    return record;
  }

  async addCRMNote(recordId, text, adminId) {
    const record = await CRMRecord.findByIdAndUpdate(
      recordId,
      { $push: { notes: { text, addedBy: adminId } } },
      { new: true }
    );
    if (!record) throw AppError.notFound('CRM record not found.');
    return record;
  }

  async getFollowUps(adminId) {
    const now = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return CRMRecord.find({
      assignedTo: adminId,
      nextFollowUp: { $gte: now, $lte: tomorrow },
    }).sort({ nextFollowUp: 1 }).lean();
  }

  // ─── Activity Log ─────────────────────────────────────────
  async logActivity({ actorId, actorModel, action, resource, resourceId, description, ip, userAgent, metadata }) {
    try {
      await ActivityLog.create({
        actor: actorId, actorModel, action,
        resource: resource || '', resourceId: resourceId || '',
        description: description || '', ip: ip || '', userAgent: userAgent || '',
        metadata: metadata || {},
      });
    } catch (err) {
      logger.error(`Activity log failed: ${err.message}`);
    }
  }

  async getActivityLogs({ query }) {
    const { page, limit } = parsePagination(query);
    const skip = (page - 1) * limit;
    const filter = {};
    if (query.actorId) filter.actor = query.actorId;
    if (query.action) filter.action = new RegExp(escapeRegex(query.action), 'i');

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ActivityLog.countDocuments(filter),
    ]);
    return { logs, total, page, limit };
  }

  // ─── Seed super admin ─────────────────────────────────────
  async seedSuperAdmin() {
    const exists = await AdminUser.findOne({ role: ROLES.SUPER_ADMIN });
    if (exists) return;

    // FIX C-6: No fallback password — config/index.js already enforces these are set
    const config = require('../../config');
    await AdminUser.create({
      fullName: 'Super Admin',
      email: config.admin.email,
      password: config.admin.password,
      role: ROLES.SUPER_ADMIN,
      status: 'active',
      permissions: {
        vendors: { view: true, edit: true, approve: true, delete: true },
        users: { view: true, edit: true, delete: true },
        leads: { view: true, edit: true, assign: true },
        appointments: { view: true, edit: true },
        payments: { view: true, refund: true },
        blogs: { view: true, create: true, edit: true, delete: true },
        reports: { view: true },
        settings: { view: true, edit: true },
      },
    });
    logger.info('Super admin seeded successfully.');
  }
}

module.exports = new AdminService();
