/**
 * Activity logging middleware — Fix M-9.
 * Wires adminService.logActivity into the request pipeline for auditable admin actions.
 * Applied per-route or globally on admin routes.
 */
const asyncHandler = require('../utils/asyncHandler');

/**
 * Factory: create a post-response activity logger for a given action name.
 * Uses res.on('finish') so it never blocks the response.
 *
 * @param {string} action  - Human-readable action name e.g. 'vendor.approve'
 * @param {Function} [getMeta] - Optional: (req) => object of extra metadata
 */
const logActivity = (action, getMeta) => {
  return asyncHandler(async (req, res, next) => {
    res.on('finish', async () => {
      // Only log successful mutating requests
      if (res.statusCode >= 400) return;
      if (!req.user) return;

      try {
        const adminService = require('../modules/admin/admin.service');
        const actorModel = (() => {
          const role = req.userRole;
          if (role === 'vendor') return 'Vendor';
          if (['admin', 'super_admin', 'manager', 'sales', 'support'].includes(role)) return 'AdminUser';
          return 'User';
        })();

        await adminService.logActivity({
          actorId: req.user._id,
          actorModel,
          action,
          resource: req.baseUrl.split('/').pop(),
          resourceId: req.params?.id || req.params?.vendorId || '',
          description: `${req.method} ${req.originalUrl}`,
          ip: req.ip || req.connection?.remoteAddress || '',
          userAgent: req.headers['user-agent'] || '',
          metadata: getMeta ? getMeta(req) : {},
        });
      } catch (err) {
        // Never let logging errors propagate
        const logger = require('../utils/logger');
        logger.error(`Activity log error: ${err.message}`);
      }
    });

    next();
  });
};

module.exports = { logActivity };
