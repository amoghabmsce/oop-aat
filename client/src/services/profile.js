import { API_BASE, apiRequest } from '../api/client.js';
import { resolveProfileAvatar } from '../utils/profileAvatar.js';

const normalizeProfile = (profile) => ({
  ...profile,
  avatar: resolveProfileAvatar(profile.avatar || profile.avatarUrl),
  avatarUrl: resolveProfileAvatar(profile.avatarUrl || profile.avatar),
});

export const profileService = {
  async getProfile(userId) {
    const response = await apiRequest(
      userId ? `/users/${encodeURIComponent(userId)}` : '/profiles/me'
    );
    return normalizeProfile(response.data.profile);
  },

  async updateProfile(payload) {
    try {
      const response = await apiRequest('/profiles/me', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      return normalizeProfile(response.data.profile);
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
