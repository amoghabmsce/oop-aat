import { apiRequest } from './client.js';
import { authApi } from './auth.js';

/**
 * Single network layer for Campus Copilot endpoints.
 * Handles httpOnly cookies via apiRequest and refreshes expired access tokens once.
 */
async function copilotRequest(endpoint, options = {}) {
  try {
    return await apiRequest(endpoint, options);
  } catch (err) {
    const code = err?.data?.error?.code;
    if (err.status === 401 && code === 'AUTH_TOKEN_EXPIRED') {
      try {
        await authApi.refreshToken();
        return await apiRequest(endpoint, options);
      } catch (refreshErr) {
        const expiredErr = new Error('Your session expired. Please log in again.');
        expiredErr.status = 401;
        expiredErr.code = 'AUTH_SESSION_EXPIRED';
        throw expiredErr;
      }
    }
    throw err;
  }
}

export const copilotApi = {
  async sendMessage({ message, conversationId }) {
    const body = { message };
    if (conversationId) body.conversationId = conversationId;
    const res = await copilotRequest('/copilot/chat', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return res.data;
  },

  async getSuggestions({ refresh = false } = {}) {
    const query = refresh ? '?refresh=1' : '';
    const res = await copilotRequest(`/copilot/suggestions${query}`);
    return res.data;
  },

  async dismissSuggestion(kind, id) {
    const res = await copilotRequest(`/copilot/suggestions/${kind}/${id}/dismiss`, {
      method: 'POST',
    });
    return res.data;
  },

  async listConversations({ search = '', pinned, category, cursor } = {}) {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (pinned === true) params.set('pinned', 'true');
    if (category && category !== 'all') params.set('category', category);
    if (cursor) params.set('cursor', cursor);
    const qs = params.toString();
    const res = await copilotRequest(`/copilot/conversations${qs ? `?${qs}` : ''}`);
    return res.data;
  },

  async getConversation(id) {
    const res = await copilotRequest(`/copilot/conversations/${id}`);
    return res.data;
  },

  async updateConversation(id, updates) {
    const res = await copilotRequest(`/copilot/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return res.data;
  },

  async deleteConversation(id) {
    const res = await copilotRequest(`/copilot/conversations/${id}`, {
      method: 'DELETE',
    });
    return res.data;
  },

  async clearConversations() {
    const res = await copilotRequest('/copilot/conversations', {
      method: 'DELETE',
    });
    return res.data;
  },
};
