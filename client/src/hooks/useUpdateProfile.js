import { useState } from 'react';
import { useAuth } from './useAuth.js';
import { profileService } from '../services/profile.js';

export function useUpdateProfile() {
  const { setUser } = useAuth();
  const [saving, setSaving] = useState(false);

  const save = async (payload, avatarFile) => {
    setSaving(true);
    try {
      let updated = await profileService.updateProfile(payload);
      const syncUser = (profile) =>
        setUser((current) => ({
          ...current,
          ...profile,
          name: profile.fullName,
          avatar: profile.avatarUrl,
          email: profile.collegeEmail,
        }));
      syncUser(updated);
      if (avatarFile) {
        try {
          updated = await profileService.uploadAvatar(avatarFile);
        } catch (error) {
          error.profileFieldsWereSaved = true;
          throw error;
        }
        syncUser(updated);
      }
      return updated;
    } finally {
      setSaving(false);
    }
  };

  return { save, saving };
}
