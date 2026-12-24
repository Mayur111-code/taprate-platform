const AppError = require('../utils/AppError');

function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(
        new AppError(
          details[0]?.message || 'Validation failed. Please check your input.',
          400,
          'VALIDATION_ERROR',
          details
        )
      );
    }
    req[source] = result.data;
    next();
  };
}

module.exports = validate;
