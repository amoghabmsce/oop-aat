import { apiRequest } from '../../api/client.js';

/**
 * Single dedicated API file for Home and cross-cutting home feature calls.
 */

export async function fetchFeed(options = {}) {
  const {
    type = 'all',
    department,
    openOnly = true,
    endingSoon = false,
    sort = 'recommended',
    limit = 10,
    cursor,
  } = options || {};
  const params = new URLSearchParams();
  if (type && type !== 'all') params.set('type', type);
  if (department) params.set('department', department);
  if (openOnly !== undefined) params.set('openOnly', String(openOnly));
  if (endingSoon) params.set('endingSoon', 'true');
  if (sort && sort !== 'recommended') params.set('sort', sort);
  if (limit) params.set('limit', String(limit));
  if (cursor) params.set('cursor', cursor);

  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await apiRequest(`/feed${query}`);
  return response.data;
}

export async function fetchHomeStatus(options = {}) {
  const {
    since,
    type,
    department,
    openOnly = true,
    endingSoon = false,
  } = options || {};
  const params = new URLSearchParams();
  if (since) params.set('since', since);
  if (type && type !== 'all') params.set('type', type);
  if (department) params.set('department', department);
  if (openOnly !== undefined) params.set('openOnly', String(openOnly));
  if (endingSoon) params.set('endingSoon', 'true');

  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await apiRequest(`/home/status${query}`);
  return response.data;
}

export async function fetchHomeSessions() {
  const response = await apiRequest('/home/sessions');
  return response.data.sessions || [];
}

export async function fetchUpcomingSessions() {
  const response = await apiRequest('/sessions/upcoming');
  return response.data.sessions || [];
}

export async function fetchHomeSuggestions() {
  const response = await apiRequest('/home/suggestions');
  return response.data;
}

export async function dismissSuggestion(userId) {
  const response = await apiRequest(`/home/suggestions/${encodeURIComponent(userId)}/dismiss`, {
    method: 'POST',
  });
  return response.data;
}

export async function fetchUserProfile(userId) {
  const response = await apiRequest(`/users/${encodeURIComponent(userId)}`);
  return response.data.profile;
}

export async function fetchNotifications(options = {}) {
  const { limit = 20, cursor } = options || {};
  const params = new URLSearchParams();
  if (limit) params.set('limit', String(limit));
  if (cursor) params.set('cursor', cursor);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await apiRequest(`/notifications${query}`);
  return response.data;
}

export async function markNotificationsAsRead(payload = { all: true }) {
  const response = await apiRequest('/notifications/read', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function searchCampus(q) {
  const response = await apiRequest(`/search?q=${encodeURIComponent(q)}`);
  return response.data;
}

