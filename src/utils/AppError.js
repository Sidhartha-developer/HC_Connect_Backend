const HTTP = require('../constants/httpStatus');

class AppError extends Error {
  constructor(message, statusCode = HTTP.INTERNAL_ERROR, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true; // Distinguish from programmer errors
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message, errors = null) {
    return new AppError(message, HTTP.BAD_REQUEST, errors);
  }

  static unauthorized(message) {
    return new AppError(message, HTTP.UNAUTHORIZED);
  }

  static forbidden(message) {
    return new AppError(message, HTTP.FORBIDDEN);
  }

  static notFound(message) {
    return new AppError(message, HTTP.NOT_FOUND);
  }

  static conflict(message) {
    return new AppError(message, HTTP.CONFLICT);
  }

  static tooManyRequests(message) {
    return new AppError(message, HTTP.TOO_MANY_REQUESTS);
  }

  static internal(message) {
    return new AppError(message, HTTP.INTERNAL_ERROR);
  }
}

module.exports = AppError;
