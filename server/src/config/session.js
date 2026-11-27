const parsePositiveInt = (val, fallback) => {
  if (val === undefined || val === null || val === '') return fallback;
  const num = parseInt(val, 10);
  return Number.isInteger(num) && num > 0 ? num : fallback;
};

export const SESSION_TTL_DEFAULT_HOURS = parsePositiveInt(
  process.env.SESSION_TTL_DEFAULT_HOURS,
  12
);

export const SESSION_TTL_REMEMBER_DAYS = parsePositiveInt(
  process.env.SESSION_TTL_REMEMBER_DAYS,
  14
);

export const SESSION_TTL_ADMIN_REMEMBER_DAYS = parsePositiveInt(
  process.env.SESSION_TTL_ADMIN_REMEMBER_DAYS,
  7
);

/**
 * Computes the absolute expiration Date and cookie maxAge (in seconds)
 * based on the user's role and the rememberMe flag.
 *
 * Rules:
 * 1. Box unchecked (default):
 *    - Server expires after SESSION_TTL_DEFAULT_HOURS (12 hours).
 *    - Cookie has NO Max-Age and NO Expires (session cookie).
 * 2. Box checked:
 *    - Role admin: 7 days (SESSION_TTL_ADMIN_REMEMBER_DAYS, 604,800 seconds).
 *    - Role student / faculty: 14 days (SESSION_TTL_REMEMBER_DAYS, 1,209,600 seconds).
 */
export const computeSessionLifetime = (role, rememberMe = false) => {
  const isRemembered = Boolean(rememberMe);
  const now = Date.now();

  if (!isRemembered) {
    const durationMs = SESSION_TTL_DEFAULT_HOURS * 60 * 60 * 1000;
    return {
      remember: false,
      expiresAt: new Date(now + durationMs),
      maxAgeSeconds: null, // session cookie: no Max-Age / Expires
    };
  }

  const isAdmin = role === 'admin';
  const days = isAdmin ? SESSION_TTL_ADMIN_REMEMBER_DAYS : SESSION_TTL_REMEMBER_DAYS;
  const maxAgeSeconds = days * 24 * 60 * 60;
  const durationMs = maxAgeSeconds * 1000;

  return {
    remember: true,
    expiresAt: new Date(now + durationMs),
    maxAgeSeconds,
  };
};

