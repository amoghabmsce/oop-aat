export const SKILL_CATEGORIES = [
  'All',
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Academics',
  'Career',
  'Sports',
  'Other',
];

export const FORM_CATEGORIES = [
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Academics',
  'Career',
  'Sports',
  'Other',
];

export const ERROR_MESSAGES = {
  CLOSED: 'This post is closed and no longer accepts requests.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  DUPLICATE: 'You have already sent a request for this post.',
  LIMIT: 'You have too many pending requests. Wait for a reply or cancel one.',
  NOT_FOUND: 'The requested item was not found.',
  INVALID: 'Please check your input and try again.',
  NETWORK: 'Network error. Please check your connection and try again.',
  UNKNOWN: 'An unexpected error occurred. Please try again.',
};

export function getErrorMessage(err) {
  if (!err) return ERROR_MESSAGES.UNKNOWN;
  const code = err.data?.error?.code || err.code;
  if (code && ERROR_MESSAGES[code]) {
    return ERROR_MESSAGES[code];
  }
  if (code?.startsWith('INVALID_')) {
    return err.data?.error?.message || ERROR_MESSAGES.INVALID;
  }
  return err.message || ERROR_MESSAGES.UNKNOWN;
}

export function formatRelativeTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'just now';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function formatSessionDateTime(startIso, endIso) {
  if (!startIso) return '';
  const start = new Date(startIso);
  const dateStr = start.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const startTime = start.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  if (!endIso) return `${dateStr} · ${startTime}`;
  const end = new Date(endIso);
  const endTime = end.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${dateStr} · ${startTime} - ${endTime}`;
}

export function formatSessionDateTile(startIso) {
  if (!startIso) return { month: '', day: '', weekday: '' };
  const d = new Date(startIso);
  return {
    month: d.toLocaleDateString(undefined, { month: 'short' }).toUpperCase(),
    day: d.getDate(),
    weekday: d.toLocaleDateString(undefined, { weekday: 'short' }),
  };
}

