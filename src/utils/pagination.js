const { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } = require('../constants/app');

/**
 * Parse page and limit from request query
 * @param {object} query - req.query
 * @returns {{ page, limit, skip }}
 */
const parsePagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || DEFAULT_PAGE);
  const limit = Math.min(
    MAX_LIMIT,
    Math.max(1, parseInt(query.limit, 10) || DEFAULT_LIMIT)
  );
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

/**
 * Build sort object from query string
 * Examples: "createdAt" → { createdAt: 1 }
 *           "-createdAt" → { createdAt: -1 }
 *           "name,-createdAt" → { name: 1, createdAt: -1 }
 * @param {string} sortStr
 * @param {object} allowedFields - whitelist e.g. { createdAt:1, name:1 }
 * @returns {object}
 */
const parseSort = (sortStr, allowedFields = {}) => {
  const sort = {};
  if (!sortStr) return { createdAt: -1 };

  sortStr.split(',').forEach((field) => {
    const direction = field.startsWith('-') ? -1 : 1;
    const key = field.replace(/^-/, '');
    if (!allowedFields || allowedFields[key]) {
      sort[key] = direction;
    }
  });

  return Object.keys(sort).length ? sort : { createdAt: -1 };
};

module.exports = { parsePagination, parseSort };
