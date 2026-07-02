// ─── lead.repository.js ───────────────────────────────────
const Lead = require('./lead.model');
const { buildSearchFilter } = require('../../utils/helpers');

class LeadRepository {
  async create(data) { return Lead.create(data); }

  async findById(id) {
    return Lead.findById(id)
      .populate('user', 'fullName email mobile')
      .populate('vendor', 'clinicName doctorName email mobile');
  }

  async findAll({ query = {}, page = 1, limit = 10, sort = { createdAt: -1 } } = {}) {
    const skip = (page - 1) * limit;
    const [leads, total] = await Promise.all([
      Lead.find(query).sort(sort).skip(skip).limit(limit)
        .populate('user', 'fullName email mobile')
        .populate('vendor', 'clinicName doctorName')
        .lean(),
      Lead.countDocuments(query),
    ]);
    return { leads, total };
  }

  async search({ userId, vendorId, status, category, page, limit, sort }) {
    const filter = {};
    if (userId) filter.user = userId;
    if (vendorId) filter.vendor = vendorId;
    if (status) filter.status = status;
    if (category) filter.category = category;
    return this.findAll({ query: filter, page, limit, sort });
  }

  async updateById(id, update) {
    return Lead.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  }
}

module.exports = new LeadRepository();
