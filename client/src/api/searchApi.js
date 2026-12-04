import { apiRequest } from './client.js';

export const searchApi = {
  async searchCampus(
    { q, type = 'all', kind = 'all', openOnly = false, cursor = null, limit = 10 },
    { signal } = {}
  ) {
    const params = new URLSearchParams();
    params.set('q', q);
    params.set('type', type);
    params.set('kind', kind);
    if (openOnly) params.set('openOnly', 'true');
    if (cursor) params.set('cursor', cursor);
    if (limit) params.set('limit', String(limit));
    const res = await apiRequest(`/search?${params.toString()}`, { signal });
    return res.data;
  },

  async getSuggestions({ signal } = {}) {
    const res = await apiRequest('/search/suggestions', { signal });
    return res.data;
  },
};
