export class AppError extends Error {
  constructor(statusCode, code, message, field = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.field = field;
  }
}

export function parseId(raw, fieldName = 'id') {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError(400, 'INVALID_ID', `${fieldName} must be a positive integer.`, fieldName);
  }
  return num;
}

export function requireNonEmptyString(val, fieldName, minLen = 1, maxLen = 500) {
  if (typeof val !== 'string' || val.trim().length < minLen) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `${fieldName} must be at least ${minLen} character(s).`,
      fieldName
    );
  }
  const trimmed = val.trim();
  if (trimmed.length > maxLen) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `${fieldName} must be at most ${maxLen} characters.`,
      fieldName
    );
  }
  return trimmed;
}

export function shouldShowSql() {
  return process.env.DEMO_SHOW_SQL === 'true' && process.env.NODE_ENV !== 'production';
}

export function sendSuccess(res, data, statusCode = 200, sqlMeta = null, extra = {}) {
  const body = {
    success: true,
    data,
    ...extra,
  };
  if (shouldShowSql() && sqlMeta) {
    body.sql = sqlMeta.sql;
    body.params = sqlMeta.params;
  }
  return res.status(statusCode).json(body);
}

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
