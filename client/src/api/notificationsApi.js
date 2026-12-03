import { apiRequest } from './client.js';
import { authApi } from './auth.js';

/**
 * Single network layer for /api/notifications endpoints.
 * Handles httpOnly cookies via apiRequest and refreshes expired access tokens once.
 */
async function notificationsRequest(endpoint, options = {}) {
  try {
    return await apiRequest(endpoint, options);
  } catch (err) {
    const code = err?.data?.error?.code;
    if (err.status === 401 && code === 'AUTH_TOKEN_EXPIRED') {
      try {
        await authApi.refreshToken();
        return await apiRequest(endpoint, options);
      } catch {
        const expiredErr = new Error('Your session expired. Please log in again.');
        expiredErr.status = 401;
        expiredErr.code = 'AUTH_SESSION_EXPIRED';
        throw expiredErr;
      }
    }
    throw err;
  }
}

export const notificationsApi = {
  async list({ limit = 10, cursor = null, filter = 'all' } = {}) {
    const params = new URLSearchParams();
    params.set('limit', String(limit));
    if (filter && filter !== 'all') params.set('filter', filter);
    if (cursor) params.set('cursor', cursor);
    const res = await notificationsRequest(`/notifications?${params.toString()}`);
    return res.data;
  },

  async getUnreadCount() {
    const res = await notificationsRequest('/notifications/unread-count');
    return res.data;
  },

  async markRead(id) {
    const res = await notificationsRequest(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
    return res.data;
  },

  async markAllRead() {
    const res = await notificationsRequest('/notifications/read-all', {
      method: 'PATCH',
    });
    return res.data;
  },

  async remove(id) {
    const res = await notificationsRequest(`/notifications/${id}`, {
      method: 'DELETE',
    });
    return res.data;
  },
};
