const { Prisma } = require('@prisma/client');
const { ZodError } = require('zod');

class AppError extends Error {
  /**
   * @param {string} message
   * @param {number} statusCode
   * @param {Array} [errors]
   */
  constructor(message, statusCode = 500, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const notFoundHandler = (req, res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404));
};

const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = Array.isArray(err.errors) ? err.errors : [];

  if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002': {
        statusCode = 409;
        const target = Array.isArray(err.meta?.target)
          ? err.meta.target.join(', ')
          : err.meta?.target || 'resource';
        message = `Duplicate value for ${target}`;
        break;
      }
      case 'P2025':
        statusCode = 404;
        message = 'Requested resource was not found';
        break;
      case 'P2003':
      case 'P2023':
        statusCode = 400;
        message = 'Invalid reference or identifier';
        break;
      default:
        statusCode = 500;
        message = 'Database operation failed';
    }
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = 'Invalid database query parameters';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired';
  } else if (err.name === 'MulterError') {
    statusCode = 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Image file size must be 5 MB or less'
        : err.message;
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON request body';
  }

  if (statusCode >= 500 && process.env.NODE_ENV === 'production') {
    message = 'Internal server error';
    errors = [];
  }

  const response = {
    success: false,
    message,
    errors,
  };

  if (process.env.NODE_ENV === 'development' && statusCode >= 500 && !err.isOperational) {
    // Log unexpected errors in development without exposing stack in JSON response
    console.error(err);
  }

  return res.status(statusCode).json(response);
};

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
