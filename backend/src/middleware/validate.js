const AppError = require('../utils/AppError');

/**
 * Validates req.body against a Zod schema before the controller runs.
 * Equivalent to @Valid @RequestBody in Spring Boot.
 */
function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(new AppError('Validation failed', 400, details));
    }

    req.body = result.data;
    return next();
  };
}

module.exports = validate;
