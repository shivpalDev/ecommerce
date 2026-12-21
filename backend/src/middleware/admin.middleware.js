const { AppError } = require('./error.middleware');

const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }

  if (req.user.role !== 'ADMIN') {
    return next(new AppError('Access denied. Admin privileges required.', 403));
  }

  return next();
};

module.exports = requireAdmin;
