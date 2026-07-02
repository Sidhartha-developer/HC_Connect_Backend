const leadRepo = require('./lead.repository');
const vendorRepo = require('../vendor/vendor.repository');
const { parsePagination, parseSort } = require('../../utils/pagination');
const AppError = require('../../utils/AppError');
const MESSAGES = require('../../constants/messages');
const { LEAD_STATUS, ROLES } = require('../../constants/enums');
const { sendEmail } = require('../../utils/emailService');
const logger = require('../../utils/logger');
const { escapeHtml } = require('../../utils/sanitizeHtml');

const SORT_WHITELIST = { createdAt: 1, status: 1, category: 1 };

class LeadService {
  async createLead({ body, userId, isGuest }) {
    const { vendorId, category, requirement, guestName, guestMobile, guestEmail } = body;

    // Validate vendor exists if specified
    if (vendorId) {
      const vendor = await vendorRepo.findById(vendorId);
      if (!vendor || vendor.status !== 'approved') {
        throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);
      }
    }

    const leadData = {
      category,
      requirement,
      vendor: vendorId || null,
      user: isGuest ? null : userId,
      guestName: isGuest ? guestName : '',
      guestMobile: isGuest ? guestMobile : '',
      guestEmail: isGuest ? guestEmail || '' : '',
      statusHistory: [{ status: LEAD_STATUS.NEW, byModel: isGuest ? null : 'User' }],
    };

    const lead = await leadRepo.create(leadData);

    // Increment vendor lead count
    if (vendorId) {
      await vendorRepo.incrementLeadCount(vendorId);
      // Notify vendor
      const vendor = await vendorRepo.findById(vendorId);
      if (vendor?.notificationPreferences?.email) {
        const requesterName = isGuest ? guestName : 'A registered user';
        sendEmail({
          to: vendor.email,
          subject: 'HC Connect – New Lead Received',
          html: `<p>Dear ${escapeHtml(vendor.doctorName)},</p>
                 <p>You have received a new lead from <strong>${escapeHtml(requesterName)}</strong>.</p>
                 <p><strong>Category:</strong> ${escapeHtml(category)}</p>
                 <p><strong>Requirement:</strong> ${escapeHtml(requirement)}</p>
                 <p>Log in to your dashboard to respond.</p>`,
        }).catch(() => {});
      }
    }

    return lead;
  }

  async getLeadById(leadId, requesterId, requesterRole) {
    const lead = await leadRepo.findById(leadId);
    if (!lead) throw AppError.notFound(MESSAGES.LEAD_NOT_FOUND);

    // Access control
    if (requesterRole === ROLES.USER && lead.user?._id.toString() !== requesterId) {
      throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);
    }
    if (requesterRole === ROLES.VENDOR && lead.vendor?._id.toString() !== requesterId) {
      throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);
    }
    return lead;
  }

  async getMyLeads({ userId, role, query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const filter = role === ROLES.VENDOR
      ? { vendorId: userId, status: query.status, category: query.category }
      : { userId, status: query.status, category: query.category };
    const { leads, total } = await leadRepo.search({ ...filter, page, limit, sort });
    return { leads, total, page, limit };
  }

  async updateLeadStatus(leadId, { status, note }, updaterId, updaterRole) {
    const lead = await leadRepo.findById(leadId);
    if (!lead) throw AppError.notFound(MESSAGES.LEAD_NOT_FOUND);

    if (updaterRole === ROLES.VENDOR && lead.vendor?._id.toString() !== updaterId) {
      throw AppError.forbidden(MESSAGES.AUTH_FORBIDDEN);
    }

    const byModel = updaterRole === ROLES.VENDOR ? 'Vendor' : 'AdminUser';
    const updated = await leadRepo.updateById(leadId, {
      $set: { status },
      $push: {
        statusHistory: { status, changedBy: updaterId, byModel, note },
      },
    });
    return updated;
  }

  async assignLead(leadId, vendorId, adminId) {
    const lead = await leadRepo.findById(leadId);
    if (!lead) throw AppError.notFound(MESSAGES.LEAD_NOT_FOUND);
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor || vendor.status !== 'approved') throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);

    const updated = await leadRepo.updateById(leadId, {
      $set: { vendor: vendorId },
      $push: { statusHistory: { status: lead.status, changedBy: adminId, byModel: 'AdminUser', note: `Assigned to ${vendor.clinicName}` } },
    });

    await vendorRepo.incrementLeadCount(vendorId);
    return updated;
  }

  async getAllLeads({ query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const { leads, total } = await leadRepo.search({
      userId: query.userId,
      vendorId: query.vendorId,
      status: query.status,
      category: query.category,
      page,
      limit,
      sort,
    });
    return { leads, total, page, limit };
  }
}

module.exports = new LeadService();
