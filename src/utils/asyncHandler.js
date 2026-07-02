/**
 * Wraps an async route handler and passes any rejected promises to next()
 * Eliminates try-catch boilerplate in every controller method.
 *
 * @param {Function} fn - async express handler
 * @returns {Function}
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
