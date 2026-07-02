const vendorRepo = require('./vendor.repository');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../utils/uploadHelper');
const { parsePagination, parseSort } = require('../../utils/pagination');
const AppError = require('../../utils/AppError');
const MESSAGES = require('../../constants/messages');
const { CLOUDINARY_FOLDERS } = require('../../constants/app');
const { VENDOR_STATUS } = require('../../constants/enums');
const { sendVendorApprovalEmail } = require('../../utils/emailService');
const logger = require('../../utils/logger');

const SORT_WHITELIST = {
  createdAt: 1, clinicName: 1, doctorName: 1, averageRating: 1,
  experience: 1, totalLeads: 1, status: 1,
};

// FIX C-5: Explicit whitelist of fields a vendor is allowed to request changes for.
// Prevents mass-assignment when pendingChanges is spread onto $set.
const ALLOWED_PENDING_CHANGE_FIELDS = new Set([
  'clinicName', 'doctorName', 'description', 'experience', 'qualifications',
  'registrationNumber', 'consultationFee', 'services', 'workingHours', 'address', 'website',
]);

const sanitizePendingChanges = (body) => {
  const safe = {};
  for (const [key, value] of Object.entries(body)) {
    if (ALLOWED_PENDING_CHANGE_FIELDS.has(key)) {
      safe[key] = value;
    }
  }
  return safe;
};

class VendorService {
  // ─── Public ───────────────────────────────────────────────
  async getPublicVendors({ query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);

    // FIX M-3: Validate both lat and lng are finite numbers before geospatial query
    const lat = parseFloat(query.lat);
    const lng = parseFloat(query.lng);
    const hasValidCoords = !isNaN(lat) && !isNaN(lng) && isFinite(lat) && isFinite(lng);

    if (hasValidCoords) {
      const { vendors, total } = await vendorRepo.findNearby({
        lat,
        lng,
        maxDistanceKm: parseFloat(query.radius) || 10,
        category: query.category,
        page,
        limit,
      });
      return { vendors, total, page, limit };
    }

    const { vendors, total } = await vendorRepo.search({
      search: query.search,
      status: VENDOR_STATUS.APPROVED,
      category: query.category,
      city: query.city,
      minExp: query.minExp,
      maxExp: query.maxExp,
      minRating: query.minRating,
      isFeatured: undefined,
      page,
      limit,
      sort,
    });
    return { vendors, total, page, limit };
  }

  async getPublicVendorProfile(vendorId) {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor || vendor.status !== VENDOR_STATUS.APPROVED) {
      throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);
    }
    return vendor;
  }

  async getFeaturedVendors() {
    return vendorRepo.getFeaturedVendors(8);
  }

  // ─── Vendor self-service ──────────────────────────────────
  async getMyProfile(vendorId) {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor) throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);
    return vendor;
  }

  async updateMyProfile(vendorId, body) {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor) throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);

    // FIX M-7: Apply notificationPreferences immediately — no admin review needed
    const immediateUpdate = {};
    if (body.notificationPreferences) {
      immediateUpdate.notificationPreferences = body.notificationPreferences;
    }

    // FIX C-5: Only whitelist-approved fields go into pendingChanges
    const { notificationPreferences, ...profileFields } = body;
    const sanitized = sanitizePendingChanges(profileFields);

    const updateOps = {};
    if (Object.keys(immediateUpdate).length > 0) {
      updateOps.$set = { ...immediateUpdate };
    }

    if (Object.keys(sanitized).length > 0) {
      updateOps.$set = {
        ...(updateOps.$set || {}),
        pendingChanges: sanitized,
        pendingChangesStatus: 'pending',
      };
    }

    if (Object.keys(updateOps).length > 0) {
      await vendorRepo.updateById(vendorId, updateOps);
    }

    return { message: MESSAGES.VENDOR_UPDATED };
  }

  async updateProfileImage(vendorId, file) {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor) throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);

    if (vendor.profileImage?.publicId) {
      await deleteFromCloudinary(vendor.profileImage.publicId);
    }

    const result = await uploadToCloudinary(file.buffer, CLOUDINARY_FOLDERS.CLINIC_IMAGES, {
      mimeType: file.mimetype,
      transformation: [{ width: 600, height: 600, crop: 'fill' }],
    });

    return vendorRepo.updateById(vendorId, {
      $set: { profileImage: { url: result.secure_url, publicId: result.public_id } },
    });
  }

  async addGalleryImage(vendorId, file, caption = '') {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor) throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);
    if (vendor.gallery.length >= 20) {
      throw AppError.badRequest('Gallery limit reached (max 20 images).');
    }

    const result = await uploadToCloudinary(file.buffer, CLOUDINARY_FOLDERS.VENDOR_GALLERY, {
      mimeType: file.mimetype,
      transformation: [{ width: 1200, height: 800, crop: 'limit' }],
    });

    return vendorRepo.addGalleryItem(vendorId, {
      url: result.secure_url,
      publicId: result.public_id,
      caption,
    });
  }

  async removeGalleryImage(vendorId, itemId) {
    const item = await vendorRepo.findGalleryItem(vendorId, itemId);
    if (!item) throw AppError.notFound('Gallery image not found.');
    await deleteFromCloudinary(item.publicId);
    return vendorRepo.removeGalleryItem(vendorId, itemId);
  }

  async getVendorDashboardStats(vendorId) {
    const Appointment = require('../appointment/appointment.model');
    const Lead = require('../lead/lead.model');
    const Subscription = require('../subscription/subscription.model');

    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor) throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);

    const [totalLeads, totalAppointments, activeSubscription] = await Promise.all([
      Lead.countDocuments({ vendor: vendorId }),
      Appointment.countDocuments({ vendor: vendorId }),
      // FIX L-8: correct field name is endDate, not expiresAt
      Subscription.findOne({ vendor: vendorId, status: 'active' }).select('plan endDate status').lean(),
    ]);

    return {
      totalLeads,
      totalAppointments,
      totalRevenue: vendor.totalRevenue,
      averageRating: vendor.averageRating,
      totalReviews: vendor.totalReviews,
      subscriptionStatus: activeSubscription
        ? { plan: activeSubscription.plan, expiresAt: activeSubscription.endDate }
        : null,
    };
  }

  // ─── Admin ────────────────────────────────────────────────
  async getAllVendors({ query }) {
    const { page, limit } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const { vendors, total } = await vendorRepo.search({
      search: query.search,
      status: query.status,
      category: query.category,
      city: query.city,
      minExp: query.minExp,
      maxExp: query.maxExp,
      minRating: query.minRating,
      isFeatured: query.isFeatured,
      page,
      limit,
      sort,
    });
    return { vendors, total, page, limit };
  }

  async getVendorById(vendorId) {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor) throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);
    return vendor;
  }

  async approveVendor(vendorId, { approved, rejectionReason, adminNotes }, adminId) {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor) throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);

    const update = {
      status: approved ? VENDOR_STATUS.APPROVED : VENDOR_STATUS.REJECTED,
      approvedBy: adminId,
      approvedAt: approved ? new Date() : null,
      adminNotes: adminNotes || '',
      rejectionReason: approved ? '' : rejectionReason,
    };

    await vendorRepo.updateById(vendorId, { $set: update });

    sendVendorApprovalEmail(vendor.email, vendor.doctorName, approved).catch((err) =>
      logger.error(`Vendor approval email failed: ${err.message}`)
    );

    return { message: approved ? MESSAGES.VENDOR_APPROVED : MESSAGES.VENDOR_REJECTED };
  }

  // FIX C-5: Whitelist fields when applying pendingChanges to vendor document
  async approvePendingChanges(vendorId, approved, adminId) {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor) throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);
    if (vendor.pendingChangesStatus !== 'pending') {
      throw AppError.badRequest('No pending changes to review.');
    }

    if (approved && vendor.pendingChanges) {
      // C-5: Only apply whitelisted fields — re-sanitize even from DB to be safe
      const safeChanges = sanitizePendingChanges(vendor.pendingChanges);
      await vendorRepo.updateById(vendorId, {
        $set: { ...safeChanges, pendingChanges: null, pendingChangesStatus: 'approved' },
      });
    } else {
      await vendorRepo.updateById(vendorId, {
        $set: { pendingChanges: null, pendingChangesStatus: 'rejected' },
      });
    }
    return { message: approved ? 'Profile changes approved.' : 'Profile changes rejected.' };
  }

  async blockVendor(vendorId) {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor) throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);
    if (vendor.status === VENDOR_STATUS.BLOCKED) throw AppError.conflict('Vendor is already blocked.');
    await vendorRepo.updateById(vendorId, { $set: { status: VENDOR_STATUS.BLOCKED } });
    return { message: MESSAGES.VENDOR_BLOCKED };
  }

  async unblockVendor(vendorId) {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor) throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);
    if (vendor.status !== VENDOR_STATUS.BLOCKED) throw AppError.conflict('Vendor is not blocked.');
    await vendorRepo.updateById(vendorId, { $set: { status: VENDOR_STATUS.APPROVED } });
    return { message: MESSAGES.VENDOR_UNBLOCKED };
  }

  async toggleFeatured(vendorId) {
    const vendor = await vendorRepo.findById(vendorId);
    if (!vendor) throw AppError.notFound(MESSAGES.VENDOR_NOT_FOUND);
    const updated = await vendorRepo.updateById(vendorId, { $set: { isFeatured: !vendor.isFeatured } });
    return { isFeatured: updated.isFeatured };
  }
}

module.exports = new VendorService();
