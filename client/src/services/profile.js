import { profileApi } from '../api/profileApi.js';

export const profileService = {
  async getProfile(userId, username = null) {
    if (username) {
      return profileApi.getProfileByUsername(username);
    }
    if (userId) {
      return profileApi.getProfileById(userId);
    }
    return profileApi.getOwnProfile();
  },

  updateProfile(payload) {
    return profileApi.updateProfile(payload);
  },

  updateUsername(username) {
    return profileApi.updateUsername(username);
  },

  uploadAvatar(file) {
    return profileApi.uploadAvatar(file);
  },
};
