const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

/**
 * Ensures route parameters (like :groupId) are valid MongoDB ObjectIds.
 */
function validateObjectId(...paramNames) {
  return (req, _res, next) => {
    for (const param of paramNames) {
      const value = req.params[param];
      if (!mongoose.Types.ObjectId.isValid(value)) {
        return next(new AppError(`Invalid ${param}: "${value}"`, 400));
      }
    }
    return next();
  };
}

module.exports = validateObjectId;
