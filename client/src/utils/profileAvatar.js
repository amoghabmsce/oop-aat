import { API_BASE } from '../api/client.js';

const getOrigin = () =>
  typeof window === 'undefined' ? 'http://localhost' : window.location.origin;

export function resolveProfileAvatar(value) {
  if (typeof value !== 'string') return '';

  const source = value.trim();
  if (!source || /^(?:null|undefined)$/i.test(source)) return '';

  try {
    if (/^blob:/i.test(source)) {
      return new URL(source).protocol === 'blob:' ? source : '';
    }

    if (/^[a-z][a-z\d+.-]*:/i.test(source) && !/^https?:\/\//i.test(source)) {
      return '';
    }

    const base = new URL(API_BASE, getOrigin());
    const resolved = new URL(source, base);
    return ['http:', 'https:'].includes(resolved.protocol)
      ? resolved.toString()
      : '';
  } catch {
    return '';
  }
}

export function getInitials(name = '') {
  if (typeof name !== 'string') return '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  return `${parts[0][0]}${parts.length > 1 ? parts.at(-1)[0] : parts[0][1] || ''}`
    .toUpperCase();
}

export function requiresCredentialedAvatarRequest(value) {
  const resolved = resolveProfileAvatar(value);
  if (!resolved) return false;

  const sourceUrl = new URL(resolved);
  const apiUrl = new URL(API_BASE, getOrigin());
  return (
    sourceUrl.origin !== getOrigin() &&
    sourceUrl.origin === apiUrl.origin &&
    sourceUrl.pathname.includes('/profiles/') &&
    sourceUrl.pathname.endsWith('/avatar')
  );
}
