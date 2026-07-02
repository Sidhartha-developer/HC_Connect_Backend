const HTTP = require('../constants/httpStatus');

class ApiResponse {
  /**
   * Send a successful response
   * @param {object} res - Express response object
   * @param {string} message
   * @param {any} data
   * @param {number} statusCode
   * @param {object} meta - pagination, extra metadata
   */
  static success(res, message, data = null, statusCode = HTTP.OK, meta = null) {
    const payload = { success: true, message };
    if (data !== null) payload.data = data;
    if (meta !== null) payload.meta = meta;
    return res.status(statusCode).json(payload);
  }

  static created(res, message, data = null) {
    return ApiResponse.success(res, message, data, HTTP.CREATED);
  }

  static noContent(res) {
    return res.status(HTTP.NO_CONTENT).end();
  }

  /**
   * Send an error response
   */
  static error(res, message, statusCode = HTTP.INTERNAL_ERROR, errors = null) {
    const payload = { success: false, message };
    if (errors !== null) payload.errors = errors;
    return res.status(statusCode).json(payload);
  }

  static badRequest(res, message, errors = null) {
    return ApiResponse.error(res, message, HTTP.BAD_REQUEST, errors);
  }

  static unauthorized(res, message) {
    return ApiResponse.error(res, message, HTTP.UNAUTHORIZED);
  }

  static forbidden(res, message) {
    return ApiResponse.error(res, message, HTTP.FORBIDDEN);
  }

  static notFound(res, message) {
    return ApiResponse.error(res, message, HTTP.NOT_FOUND);
  }

  static conflict(res, message) {
    return ApiResponse.error(res, message, HTTP.CONFLICT);
  }

  static tooManyRequests(res, message) {
    return ApiResponse.error(res, message, HTTP.TOO_MANY_REQUESTS);
  }
}

/**
 * Build pagination meta from mongoose query results
 */
const paginationMeta = ({ total, page, limit }) => ({
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit),
  hasNextPage: page * limit < total,
  hasPrevPage: page > 1,
});

module.exports = { ApiResponse, paginationMeta };
