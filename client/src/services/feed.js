import { apiRequest } from '../api/client.js';

const serializePostInput = ({ type, description }) => ({
  type,
  description,
});

export const feedService = {
  async list({ type, limit = 10, cursor, countOnly = false, since, department } = {}) {
    const params = new URLSearchParams();
    if (type) params.set('type', type);
    if (department) params.set('department', department);
    if (limit) params.set('limit', String(limit));
    if (cursor) params.set('cursor', cursor);
    if (countOnly) params.set('countOnly', 'true');
    if (since) params.set('since', since);
    const query = params.size ? `?${params.toString()}` : '';
    const response = await apiRequest(`/posts${query}`);
    return response.data;
  },

  async create(input) {
    const response = await apiRequest('/posts', {
      method: 'POST',
      body: JSON.stringify(serializePostInput(input)),
    });
    return response.data.item;
  },

  async remove(postId) {
    await apiRequest(`/posts/${encodeURIComponent(postId)}`, {
      method: 'DELETE',
    });
  },
};
