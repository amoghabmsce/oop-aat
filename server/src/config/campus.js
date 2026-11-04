export const CAMPUS_TZ = process.env.CAMPUS_TZ || 'Asia/Kolkata';

/**
 * Returns today's date formatted as YYYY-MM-DD in CAMPUS_TZ.
 */
export function getTodayInCampusTz(now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: CAMPUS_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}

/**
 * Validates if a calendar date string (YYYY-MM-DD) is in the past relative to today in CAMPUS_TZ.
 */
export function isDateInPast(dateStr, today = getTodayInCampusTz()) {
  if (!dateStr || typeof dateStr !== 'string') return true;
  return dateStr < today;
}

/**
 * Compares two YYYY-MM-DD strings.
 */
export function isBeforeDate(dateStr1, dateStr2) {
  return dateStr1 < dateStr2;
}

