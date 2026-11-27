import crypto from 'crypto';

export const OAUTH_STATE_COOKIE = 'oauth_state_pkce';
export const OAUTH_STATE_MAX_AGE = 10 * 60 * 1000;
const getDevFallbackSecret = () => {
  const seed =
    process.env.JWT_ACCESS_SECRET ||
    'campus_connect_oauth_dev_state_fallback_seed_key_32_chars';
  return crypto.createHash('sha256').update(seed).digest();
};

const developmentKey =
  process.env.NODE_ENV === 'production' ? null : getDevFallbackSecret();

export const OAUTH_BOOT_ID =
  process.env.OAUTH_STATE_SECRET && process.env.OAUTH_STATE_SECRET.length >= 32
    ? crypto
        .createHash('sha256')
        .update(`campus_connect_boot_${process.env.OAUTH_STATE_SECRET}`)
        .digest('hex')
        .slice(0, 32)
    : process.env.NODE_ENV !== 'production'
      ? crypto
          .createHash('sha256')
          .update(`campus_connect_dev_boot_${process.env.JWT_ACCESS_SECRET || 'dev_boot'}`)
          .digest('hex')
          .slice(0, 32)
      : crypto.randomBytes(16).toString('hex');

const getEncryptionKey = () => {
  const secret = process.env.OAUTH_STATE_SECRET;
  if (secret) {
    if (secret.length < 32) {
      throw new Error('OAUTH_STATE_SECRET must contain at least 32 characters.');
    }
    return crypto.createHash('sha256').update(secret).digest();
  }
  if (developmentKey) return developmentKey;
  throw new Error('OAUTH_STATE_SECRET must be configured in production.');
};

export const validateOAuthStateConfig = () => {
  getEncryptionKey();
};

export const encryptOAuthState = (
  payload,
  { key = getEncryptionKey(), bootId = OAUTH_BOOT_ID, now = Date.now() } = {}
) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(OAUTH_STATE_COOKIE));
  const encrypted = Buffer.concat([
    cipher.update(
      JSON.stringify({
        ...payload,
        bootId,
        issuedAt: now,
      }),
      'utf8'
    ),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [iv, tag, encrypted].map((part) => part.toString('base64url')).join('.');
};

export const decryptOAuthState = (
  value,
  { key = getEncryptionKey(), bootId = OAUTH_BOOT_ID, now = Date.now() } = {}
) => {
  if (typeof value !== 'string') throw new Error('Invalid OAuth state cookie.');
  const [encodedIv, encodedTag, encodedData, ...extra] = value.split('.');
  if (!encodedIv || !encodedTag || !encodedData || extra.length) {
    throw new Error('Invalid OAuth state cookie.');
  }

  const iv = Buffer.from(encodedIv, 'base64url');
  const tag = Buffer.from(encodedTag, 'base64url');
  const encrypted = Buffer.from(encodedData, 'base64url');
  if (iv.length !== 12 || tag.length !== 16 || encrypted.length === 0) {
    throw new Error('Invalid OAuth state cookie.');
  }

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAAD(Buffer.from(OAUTH_STATE_COOKIE));
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]).toString('utf8');
  const payload = JSON.parse(plaintext);
  const age = now - payload.issuedAt;
  if (
    payload.bootId !== bootId ||
    !Number.isFinite(age) ||
    age < 0 ||
    age > OAUTH_STATE_MAX_AGE
  ) {
    throw new Error('OAuth state expired.');
  }
  return payload;
};

export const oauthCookieOptions = (req) => ({
  httpOnly: true,
  secure: isHttpsRequest(req),
  sameSite: 'lax',
  maxAge: OAUTH_STATE_MAX_AGE,
  path: '/',
});

export const clearOAuthStateCookie = (res, req) => {
  res.clearCookie(OAUTH_STATE_COOKIE, {
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: 'lax',
    path: '/',
  });
};

export const isHttpsRequest = (req) => {
  if (req?.secure) return true;
  if (process.env.NODE_ENV !== 'production') return false;
  return req?.get?.('x-forwarded-proto')?.split(',')[0].trim() === 'https';
};
