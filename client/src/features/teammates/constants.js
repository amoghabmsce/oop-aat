export const CAMPUS_TZ = 'Asia/Kolkata';

export function formatCalendarDate(dateStr) {
  if (!dateStr) return '';
  try {
    const [year, month, day] = dateStr.split('-');
    if (!year || !month || !day) return dateStr;
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return dateStr;
  }
}

export function formatRelativeTime(dateInput) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatCalendarDate(dateInput.slice(0, 10));
}

export function getTodayDateString() {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: CAMPUS_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

export function formatDaysRemaining(applyByStr) {
  if (!applyByStr) return '';
  const todayStr = getTodayDateString();
  if (applyByStr < todayStr) return 'Closed';
  if (applyByStr === todayStr) return 'Closes today';
  const [y1, m1, d1] = applyByStr.split('-').map(Number);
  const [y2, m2, d2] = todayStr.split('-').map(Number);
  const diffTime = Date.UTC(y1, m1 - 1, d1) - Date.UTC(y2, m2 - 1, d2);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return 'Closes tomorrow';
  return `Closes in ${diffDays} days`;
}
