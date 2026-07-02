const sanitizeObject = (obj) => {
  if (!obj || typeof obj !== 'object') return;

  for (const key of Object.keys(obj)) {
    // Remove MongoDB operators
    if (key.startsWith('$') || key.includes('.')) {
      delete obj[key];
      continue;
    }

    if (typeof obj[key] === 'object') {
      sanitizeObject(obj[key]);
    }
  }
};

const mongoSanitize = (req, res, next) => {
  try {
    if (req.body) sanitizeObject(req.body);
    if (req.params) sanitizeObject(req.params);

    // Express 5: req.query is read-only, so sanitize values only
    if (req.query) {
      const query = { ...req.query };
      sanitizeObject(query);
      req.sanitizedQuery = query;
    }

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = mongoSanitize;