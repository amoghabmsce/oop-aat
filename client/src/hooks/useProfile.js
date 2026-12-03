import { useCallback, useEffect, useState } from 'react';
import { profileService } from '../services/profile.js';

export function useProfile(target = null) {
  const userId = typeof target === 'object' && target !== null ? target.userId : target;
  const username = typeof target === 'object' && target !== null ? target.username : null;

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProfile(await profileService.getProfile(userId, username));
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [userId, username]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  return { profile, setProfile, loading, error, retry: loadProfile };
}
