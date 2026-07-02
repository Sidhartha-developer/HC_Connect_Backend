const userRepo = require('./user.repository');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../utils/uploadHelper');
const { parsePagination, parseSort } = require('../../utils/pagination');
const AppError = require('../../utils/AppError');
const MESSAGES = require('../../constants/messages');
const { CLOUDINARY_FOLDERS } = require('../../constants/app');
const { USER_STATUS } = require('../../constants/enums');

const SORT_WHITELIST = { createdAt: 1, fullName: 1, email: 1, status: 1 };

class UserService {
  async getProfile(userId) {
    const user = await userRepo.findById(userId);
    if (!user) throw AppError.notFound(MESSAGES.USER_NOT_FOUND);
    return user;
  }

  async updateProfile(userId, body) {
    const user = await userRepo.findById(userId);
    if (!user) throw AppError.notFound(MESSAGES.USER_NOT_FOUND);

    const updated = await userRepo.updateById(userId, { $set: body });
    return updated;
  }

  async updateAvatar(userId, file) {
    const user = await userRepo.findById(userId);
    if (!user) throw AppError.notFound(MESSAGES.USER_NOT_FOUND);

    // Delete old avatar
    if (user.avatar?.publicId) {
      await deleteFromCloudinary(user.avatar.publicId);
    }

    const result = await uploadToCloudinary(file.buffer, CLOUDINARY_FOLDERS.USER_AVATARS, {
      mimeType: file.mimetype,
      transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
    });

    const updated = await userRepo.updateById(userId, {
      $set: { avatar: { url: result.secure_url, publicId: result.public_id } },
    });

    return updated;
  }

  async getAllUsers({ query }) {
    const { page, limit, skip } = parsePagination(query);
    const sort = parseSort(query.sort, SORT_WHITELIST);
    const { users, total } = await userRepo.search({
      search: query.search,
      status: query.status,
      page,
      limit,
      sort,
    });
    return { users, total, page, limit };
  }

  async getUserById(userId) {
    const user = await userRepo.findById(userId);
    if (!user) throw AppError.notFound(MESSAGES.USER_NOT_FOUND);
    return user;
  }

  async blockUser(userId) {
    const user = await userRepo.findById(userId);
    if (!user) throw AppError.notFound(MESSAGES.USER_NOT_FOUND);
    if (user.status === USER_STATUS.BLOCKED) {
      throw AppError.conflict('User is already blocked.');
    }
    await userRepo.updateById(userId, { $set: { status: USER_STATUS.BLOCKED } });
    return { message: MESSAGES.USER_BLOCKED };
  }

  async unblockUser(userId) {
    const user = await userRepo.findById(userId);
    if (!user) throw AppError.notFound(MESSAGES.USER_NOT_FOUND);
    if (user.status !== USER_STATUS.BLOCKED) {
      throw AppError.conflict('User is not blocked.');
    }
    await userRepo.updateById(userId, { $set: { status: USER_STATUS.ACTIVE } });
    return { message: MESSAGES.USER_UNBLOCKED };
  }

  async addSavedVendor(userId, vendorId) {
    const updated = await userRepo.addSavedVendor(userId, vendorId);
    return updated?.savedVendors || [];
  }

  async removeSavedVendor(userId, vendorId) {
    const updated = await userRepo.removeSavedVendor(userId, vendorId);
    return updated?.savedVendors || [];
  }

  async getSavedVendors(userId) {
    const result = await userRepo.getSavedVendors(userId);
    return result?.savedVendors || [];
  }

  async getDashboardStats(userId) {
    const Appointment = require('../appointment/appointment.model');
    const Lead = require('../lead/lead.model');

    const [totalEnquiries, upcomingAppointments, user] = await Promise.all([
      Lead.countDocuments({ user: userId }),
      Appointment.countDocuments({ user: userId, status: 'approved', date: { $gte: new Date() } }),
      userRepo.getSavedVendors(userId),
    ]);

    return {
      totalEnquiries,
      upcomingAppointments,
      savedVendors: user?.savedVendors?.length || 0,
    };
  }
}

module.exports = new UserService();
