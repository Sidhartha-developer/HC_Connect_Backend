const HTTP = require('../constants/httpStatus');

/**
 * FIX L-8: Enforce Content-Type: application/json on mutating routes.
 * Prevents attackers from bypassing express.json() parsing with unexpected MIME types.
 * File upload routes are excluded (they use multipart/form-data via Multer).
 */
const enforceJsonContentType = (req, res, next) => {
  const mutatingMethods = ['POST', 'PUT', 'PATCH'];
  if (!mutatingMethods.includes(req.method)) return next();

  // Skip for multipart file uploads — Multer handles those
  const ct = req.headers['content-type'] || '';
  if (ct.startsWith('multipart/form-data')) return next();

  // Skip for routes that have no body (e.g. /logout, /block)
  const hasBody = req.headers['content-length'] && parseInt(req.headers['content-length'], 10) > 0;
  if (!hasBody) return next();

  if (!ct.includes('application/json')) {
    return res.status(HTTP.BAD_REQUEST).json({
      success: false,
      message: `Content-Type must be application/json for ${req.method} requests. Received: ${ct || 'none'}`,
    });
  }
  next();
};

module.exports = enforceJsonContentType;
