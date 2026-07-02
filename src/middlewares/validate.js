const AppError = require('../utils/AppError');
const HTTP = require('../constants/httpStatus');

/**
 * Middleware factory: validate req against a Joi schema
 * @param {Joi.Schema} schema
 * @param {'body'|'query'|'params'} source
 */
const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
      context: req.validationContext || {},
    });

    if (error) {
      const errors = error.details.map((d) => ({
        field: d.context.label || d.context.key,
        message: d.message.replace(/"/g, ''),
      }));
      return next(
        new AppError('Validation failed.', HTTP.BAD_REQUEST, errors)
      );
    }

    // Replace the source with the sanitized value
    req[source] = value;
    next();
  };
};

module.exports = validate;
