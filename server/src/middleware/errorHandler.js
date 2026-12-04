/**
 * Centralized Error Handling Middleware
 * Maps Mongoose/internal errors to safe, plain-language responses.
 */
export const errorHandler = (err, req, res, next) => {
  console.error(`[Error] ${req.method} ${req.url}:`, err?.code || err?.name || err?.message);

  if (err?.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please check your input and try again.',
      },
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_ID',
        message: 'The requested item identifier is invalid.',
      },
    });
  }

  const statusCode = err?.statusCode || 500;
  const message =
    statusCode >= 500
      ? 'Something went wrong on our end. Please try again.'
      : err?.message || 'Request failed.';

  return res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(err?.code && { code: err.code }),
      ...(err?.field && { field: err.field }),
    },
  });
};
