const sanitizeHtml = require('sanitize-html');

/**
 * Strip all HTML tags from a string — used for plain-text fields
 * (descriptions, requirements, comments, notes)
 */
const stripHtml = (str) => {
  if (!str || typeof str !== 'string') return str;
  return sanitizeHtml(str, { allowedTags: [], allowedAttributes: {} });
};

const escapeHtml = (str) => {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

/**
 * Allow a safe subset of HTML tags — used for rich-text fields (blog content)
 * Blocks scripts, iframes, event handlers, data: URIs, and javascript: hrefs.
 */
const sanitizeRichText = (str) => {
  if (!str || typeof str !== 'string') return str;
  return sanitizeHtml(str, {
    allowedTags: [
      'h1','h2','h3','h4','h5','h6','p','br','strong','em','u','s',
      'ul','ol','li','blockquote','pre','code','a','img','table',
      'thead','tbody','tr','th','td',
    ],
    allowedAttributes: {
      a: ['href', 'title', 'target'],
      img: ['src', 'alt', 'width', 'height'],
      '*': ['class'],
    },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowedSchemesByTag: { img: ['https'] },
    disallowedTagsMode: 'discard',
  });
};

/**
 * Joi custom() validator: strip HTML from plain-text fields.
 * Usage: Joi.string().custom(joiStripHtml)
 */
const joiStripHtml = (value, helpers) => {
  const cleaned = stripHtml(value);
  return cleaned;
};

/**
 * Joi custom() validator: sanitize rich HTML (blog content).
 */
const joiSanitizeRichText = (value, helpers) => {
  return sanitizeRichText(value);
};

module.exports = { stripHtml, sanitizeRichText, escapeHtml, joiStripHtml, joiSanitizeRichText };
