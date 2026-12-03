import { apiRequest } from './client.js';

/**
 * Network layer for past teammates history.
 */
export const teammatesApi = {
  async fetchPastTeammates({ cursor = null, limit = 10, q = '' } = {}) {
    const params = new URLSearchParams();
    params.set('limit', String(limit));
    if (cursor) params.set('cursor', cursor);
    if (q && q.trim()) params.set('q', q.trim());
    const res = await apiRequest(`/teammates/past?${params.toString()}`);
    return res.data;
  },

  async deletePastTeammateEntry(id) {
    const res = await apiRequest(`/teammates/past/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return res.data;
  },
};
