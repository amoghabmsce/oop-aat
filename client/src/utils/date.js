/**
 * Safe date and time utilities for Campus Connect.
 * Guaranteed never to throw on null, undefined, empty string, or invalid input.
 */

function parseDateSafely(input) {
  if (!input) return null;
  const d = new Date(input);
  return Number.isFinite(d.getTime()) ? d : null;
}

/**
 * Format date as relative time (e.g., "Just now", "5m ago", "2h ago", "Yesterday", "Nov 14").
 * Returns empty string on invalid/missing input.
 */
export function formatRelativeTime(dateInput) {
  const d = parseDateSafely(dateInput);
  if (!d) return '';

  const now = Date.now();
  const diffMs = now - d.getTime();

  // If in the future or under 1 minute
  if (diffMs < 60_000) {
    return 'Just now';
  }

  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) {
    return 'Yesterday';
  }
  if (diffDays < 7) {
    return `${diffDays}d ago`;
  }

  // Fallback to standard short date format
  try {
    return d.toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
      year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
    });
  } catch {
    return '';
  }
}

/**
 * Format date safely (e.g. "Nov 14, 2026" or custom options).
 * Returns fallback (default '') if input is invalid.
 */
export function formatDate(dateInput, options = {}, fallback = '') {
  const d = parseDateSafely(dateInput);
  if (!d) return fallback;

  try {
    const defaultOptions = {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      ...options,
    };
    return d.toLocaleDateString('en-IN', defaultOptions);
  } catch {
    return fallback;
  }
}

/**
 * Format time safely (e.g. "11:00 AM").
 * Returns fallback (default '') if input is invalid.
 */
export function formatTime(dateInput, options = {}, fallback = '') {
  const d = parseDateSafely(dateInput);
  if (!d) return fallback;

  try {
    const defaultOptions = {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      ...options,
    };
    return d.toLocaleTimeString('en-IN', defaultOptions);
  } catch {
    return fallback;
  }
}

/**
 * Format a session date string safely (e.g., "Today · 11:00 AM", "Tomorrow · 2:30 PM", "Sat, Nov 14 · 11:00 AM").
 */
export function formatSessionDateTime(dateInput, fallback = 'Upcoming') {
  const d = parseDateSafely(dateInput);
  if (!d) return fallback;

  try {
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const isTomorrow = d.toDateString() === tomorrow.toDateString();
    const timeStr = formatTime(d);

    if (isToday) return `Today · ${timeStr}`;
    if (isTomorrow) return `Tomorrow · ${timeStr}`;

    const dateStr = d.toLocaleDateString('en-IN', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    return `${dateStr} · ${timeStr}`;
  } catch {
    return fallback;
  }
}

