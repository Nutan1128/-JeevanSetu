/**
 * Catch-all middleware for requests that do not match any defined route.
 */
const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

/**
 * Central Express error-handling middleware.
 * All four parameters (err, req, res, next) are required so Express
 * recognizes this function as an error handler.
 */
const errorHandler = (err, req, res, next) => {
  const isProduction = process.env.NODE_ENV === 'production';

  let statusCode =
    err.statusCode ||
    err.status ||
    (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);

  let message = err.message || 'Internal server error';

  // Normalize common Mongoose/MongoDB errors into consistent client responses
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const messages = Object.values(err.errors || {}).map((item) => item.message);
    message = messages.length > 0 ? messages.join(', ') : 'Validation failed';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'resource'} identifier`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0];
    message = duplicateField
      ? `A record with this ${duplicateField} already exists`
      : 'Duplicate value error';
  }

  if (isProduction && statusCode === 500) {
    message = 'Internal server error';
  }

  const response = {
    success: false,
    message,
  };

  if (!isProduction && err.stack) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = {
  notFound,
  errorHandler,
};
