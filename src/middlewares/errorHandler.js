const logger = require('../utils/logger');
const { redact } = require('../utils/logger');
const { ApiResponse } = require('../utils/apiResponse');
const HTTP = require('../constants/httpStatus');
const MESSAGES = require('../constants/messages');

/**
 * Cast mongoose CastError (invalid ObjectId) → 400
 */
const handleCastError = (err) => {
  const message = `Invalid ${err.path}: ${err.value}`;
  return { statusCode: HTTP.BAD_REQUEST, message };
};

/**
 * Mongoose duplicate key → 409
 */
const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyValue || {})[0];
  const message = `A record with this ${field} already exists.`;
  return { statusCode: HTTP.CONFLICT, message };
};

/**
 * Mongoose validation errors → 422
 */
const handleValidationError = (err) => {
  const errors = Object.values(err.errors).map((e) => ({
    field: e.path,
    message: e.message,
  }));
  return { statusCode: HTTP.UNPROCESSABLE, message: MESSAGES.VALIDATION_ERROR, errors };
};

/**
 * JWT errors → 401
 */
const handleJWTError = () => ({
  statusCode: HTTP.UNAUTHORIZED,
  message: MESSAGES.AUTH_TOKEN_INVALID,
});

const handleJWTExpiredError = () => ({
  statusCode: HTTP.UNAUTHORIZED,
  message: 'Your session has expired. Please log in again.',
});

/**
 * Multer errors → 400
 */
const handleMulterError = (err) => ({
  statusCode: HTTP.BAD_REQUEST,
  message: err.message || 'File upload error.',
});

// ─── Global Error Handler ──────────────────────────────────
const errorHandler = (err, req, res, next) => {
  let { statusCode = HTTP.INTERNAL_ERROR, message = MESSAGES.INTERNAL_ERROR, errors = null } = err;

  // Named error transformations
  if (err.name === 'CastError') {
    const e = handleCastError(err);
    statusCode = e.statusCode;
    message = e.message;
  } else if (err.code === 11000) {
    const e = handleDuplicateKeyError(err);
    statusCode = e.statusCode;
    message = e.message;
  } else if (err.name === 'ValidationError') {
    const e = handleValidationError(err);
    statusCode = e.statusCode;
    message = e.message;
    errors = e.errors;
  } else if (err.name === 'JsonWebTokenError') {
    const e = handleJWTError();
    statusCode = e.statusCode;
    message = e.message;
  } else if (err.name === 'TokenExpiredError') {
    const e = handleJWTExpiredError();
    statusCode = e.statusCode;
    message = e.message;
  } else if (err.name === 'MulterError') {
    const e = handleMulterError(err);
    statusCode = e.statusCode;
    message = e.message;
  }

  // Log only server errors
  if (statusCode >= 500) {
    logger.error(`[${req.method}] ${req.originalUrl} → ${statusCode}: ${message}`, {
      requestId: req.id,
      stack: err.stack,
      body: redact(req.body),
      params: redact(req.params),
      query: redact(req.query),
    });
  } else if (process.env.NODE_ENV === 'development') {
    logger.warn(`[${req.method}] ${req.originalUrl} → ${statusCode}: ${message}`, {
      requestId: req.id,
    });
  }

  return ApiResponse.error(res, message, statusCode, errors);
};

/**
 * 404 handler for unmatched routes
 */
const notFoundHandler = (req, res, next) => {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.statusCode = HTTP.NOT_FOUND;
  next(err);
};

module.exports = { errorHandler, notFoundHandler };
