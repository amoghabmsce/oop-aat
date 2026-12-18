/**
 * Centralized Error Handling Middleware
 * Maps MySQL and validation errors to safe, plain-language responses.
 */
export const errorHandler = (err, req, res, _next) => {
  console.error(`[Error] ${req.method} ${req.url}:`, err?.code || err?.message);

  // MySQL duplicate entry (ER_DUP_ENTRY = 1062)
  if (err?.errno === 1062 || err?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      error: {
        code: 'DUPLICATE',
        message: 'A record with this unique value already exists.',
      },
    });
  }

  // MySQL foreign key constraint: parent row in use (ER_ROW_IS_REFERENCED_2 = 1451)
  if (err?.errno === 1451 || err?.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({
      success: false,
      error: {
        code: 'IN_USE',
        message: 'This record cannot be deleted because it is referenced by other records.',
      },
    });
  }

  // MySQL foreign key constraint: invalid reference (ER_NO_REFERENCED_ROW_2 = 1452)
  if (err?.errno === 1452 || err?.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_REFERENCE',
        message: 'Referenced record does not exist.',
      },
    });
  }

  // MySQL CHECK constraint violation (ER_CHECK_CONSTRAINT_VIOLATED = 3819)
  if (err?.errno === 3819 || err?.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'CHECK_VIOLATION',
        message: 'Input violates a database constraint. Please verify your values.',
      },
    });
  }

  // MySQL Trigger / Stored Procedure SIGNAL SQLSTATE '45000' (errno 1644)
  if (err?.errno === 1644 || err?.sqlState === '45000') {
    return res.status(409).json({
      success: false,
      error: {
        code: 'BUSINESS_RULE_VIOLATION',
        message: err?.sqlMessage || err?.message || 'Action violates a database rule.',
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
      code: err?.code || (statusCode >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST'),
      message,
      ...(err?.field && { field: err.field }),
    },
  });
};
