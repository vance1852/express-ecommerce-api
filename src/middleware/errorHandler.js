// Central error handler.
// Catches all errors passed via next(err).
// Returns structured JSON error response.
// Logs internal errors to console.
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const message = statusCode === 500 ? 'Internal server error' : err.message;

  if (statusCode === 500) {
    console.error('Unhandled error:', err);
  }

  res.status(statusCode).json({
    error: {
      message,
      code: statusCode,
    },
  });
}

module.exports = errorHandler;