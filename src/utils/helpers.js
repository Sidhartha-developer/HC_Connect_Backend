const crypto = require('crypto');

/**
 * Generate a URL-safe slug from a string
 */
const slugify = (str) =>
  str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

/**
 * Generate a unique slug by appending a short hash if needed
 */
const uniqueSlug = (str) => {
  const base = slugify(str);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
};

/**
 * Generate a random hex token
 */
const generateToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');

/**
 * Hash a token with SHA-256 (for storing reset tokens)
 */
const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

/**
 * Pick allowed fields from an object
 */
const pick = (obj, keys) =>
  keys.reduce((acc, key) => {
    if (obj && Object.prototype.hasOwnProperty.call(obj, key)) {
      acc[key] = obj[key];
    }
    return acc;
  }, {});

/**
 * Omit fields from an object
 */
const omit = (obj, keys) => {
  const result = { ...obj };
  keys.forEach((key) => delete result[key]);
  return result;
};

/**
 * Build a MongoDB text search filter
 * @param {string[]} fields
 * @param {string} search
 * @returns {object}
 */
/**
 * Escape special regex characters to prevent ReDoS attacks.
 * FIX C-8: Never construct RegExp directly from raw user input.
 */
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildSearchFilter = (fields, search) => {
  if (!search || !search.trim()) return {};
  // Use escaped, anchored prefix match for performance (avoids unbounded .*+)
  const escaped = escapeRegex(search.trim());
  const regex = new RegExp(escaped, 'i');
  return { $or: fields.map((f) => ({ [f]: regex })) };
};

/**
 * Calculate average rating from an array of ratings
 */
const calcAverageRating = (ratings) => {
  if (!ratings || ratings.length === 0) return 0;
  const sum = ratings.reduce((acc, r) => acc + r, 0);
  return Math.round((sum / ratings.length) * 10) / 10;
};

/**
 * Mask mobile number – show last 4 digits only
 */
const maskMobile = (mobile) =>
  mobile ? `${'*'.repeat(mobile.length - 4)}${mobile.slice(-4)}` : '';

module.exports = {
  slugify,
  uniqueSlug,
  generateToken,
  hashToken,
  pick,
  omit,
  escapeRegex,
  buildSearchFilter,
  calcAverageRating,
  maskMobile,
};
