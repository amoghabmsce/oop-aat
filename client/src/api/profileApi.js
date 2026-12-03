import { API_BASE, apiRequest } from './client.js';
import { resolveProfileAvatar } from '../utils/profileAvatar.js';

const normalizeProfile = (profile) => {
  if (!profile) return null;
  const avatar = resolveProfileAvatar(profile.avatar || profile.avatarUrl);
  return {
    ...profile,
    avatar,
    avatarUrl: avatar,
  };
};

export const profileApi = {
  async getOwnProfile() {
    const res = await apiRequest('/profiles/me');
    return normalizeProfile(res.data.profile);
  },

  async getProfileById(userId) {
    const res = await apiRequest(`/profiles/${encodeURIComponent(userId)}`);
    return normalizeProfile(res.data.profile);
  },

  async getProfileByUsername(username) {
    const res = await apiRequest(
      `/profiles/by-username/${encodeURIComponent(String(username).trim().toLowerCase())}`
    );
    return normalizeProfile(res.data.profile);
  },

  async getProfilePosts(userId, { section = 'created', kind = 'all', cursor = null, limit = 10 } = {}) {
    const params = new URLSearchParams({ section, kind, limit: String(limit) });
    if (cursor) params.set('cursor', cursor);
    const res = await apiRequest(`/profiles/${encodeURIComponent(userId)}/posts?${params.toString()}`);
    return res.data;
  },

  async updateProfile(payload) {
    try {
      const res = await apiRequest('/profiles/me', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      return normalizeProfile(res.data.profile);
    } catch (error) {
      error.details = error.data?.error;
      throw error;
    }
  },

  async updateUsername(username) {
    try {
      const res = await apiRequest('/profiles/me/username', {
        method: 'PATCH',
        body: JSON.stringify({ username }),
      });
      return normalizeProfile(res.data.profile);
    } catch (error) {
      error.details = error.data?.error;
      throw error;
    }
  },

  async uploadAvatar(file) {
    const formData = new FormData();
    formData.append('avatar', file);
    const response = await fetch(`${API_BASE}/profiles/me/avatar`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data?.error?.message || 'Avatar upload failed.');
      error.status = response.status;
      error.details = data?.error;
      throw error;
    }
    return normalizeProfile(data.data.profile);
  },
};
