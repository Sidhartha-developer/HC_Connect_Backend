const { verifyAccessToken } = require('../utils/jwtHelper');
const AppError = require('../utils/AppError');
const MESSAGES = require('../constants/messages');
const { ROLES } = require('../constants/enums');

// We will lazy-require models to avoid circular deps
const getModel = (role) => {
  if (role === ROLES.USER) return require('../modules/user/user.model');
  if (role === ROLES.VENDOR) return require('../modules/vendor/vendor.model');
  // Admin roles
  return require('../modules/admin/adminUser.model');
};

/**
 * Middleware: verify Bearer JWT and attach req.user
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw AppError.unauthorized(MESSAGES.AUTH_TOKEN_MISSING);
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    const Model = getModel(decoded.role);
    const entity = await Model.findById(decoded.id).select('-password -refreshToken');

    if (!entity) {
      throw AppError.unauthorized(MESSAGES.AUTH_TOKEN_INVALID);
    }

    if (entity.status === 'blocked') {
      throw AppError.unauthorized(MESSAGES.AUTH_ACCOUNT_BLOCKED);
    }

    req.user = entity;
    req.userRole = decoded.role;
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Factory: create middleware that restricts to specific roles
 * Usage: authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN)
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized(MESSAGES.AUTH_TOKEN_MISSING));
    }
    if (!roles.includes(req.userRole)) {
      return next(AppError.forbidden(MESSAGES.AUTH_FORBIDDEN));
    }
    next();
  };
};

/**
 * Optional authenticate – sets req.user if token present but doesn't fail
 */
const optionalAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return next();

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);
    const Model = getModel(decoded.role);
    const entity = await Model.findById(decoded.id).select('-password -refreshToken');
    if (entity && entity.status !== 'blocked') {
      req.user = entity;
      req.userRole = decoded.role;
    }
  } catch (_) {
    // silently ignore invalid/expired token in optional mode
  }
  next();
};

module.exports = { authenticate, authorize, optionalAuthenticate };
