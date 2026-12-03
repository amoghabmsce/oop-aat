import { useCallback, useEffect, useState } from 'react';
import { profileApi } from '../api/profileApi.js';

export function useProfilePosts(userId) {
  const [section, setSection] = useState('created');
  const [kind, setKind] = useState('all');
  const [items, setItems] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const loadInitial = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await profileApi.getProfilePosts(userId, {
        section,
        kind: section === 'ongoing' ? 'teams' : kind,
        limit: 10,
      });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setNextCursor(data?.nextCursor || null);
    } catch (err) {
      setError(err);
      setItems([]);
      setNextCursor(null);
    } finally {
      setLoading(false);
    }
  }, [userId, section, kind]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const loadMore = useCallback(async () => {
    if (!userId || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await profileApi.getProfilePosts(userId, {
        section,
        kind: section === 'ongoing' ? 'teams' : kind,
        cursor: nextCursor,
        limit: 10,
      });
      setItems((prev) => [...prev, ...(Array.isArray(data?.items) ? data.items : [])]);
      setNextCursor(data?.nextCursor || null);
    } catch (err) {
      setError(err);
    } finally {
      setLoadingMore(false);
    }
  }, [userId, nextCursor, loadingMore, section, kind]);

  return {
    section,
    setSection,
    kind,
    setKind,
    items,
    nextCursor,
    loading,
    loadingMore,
    error,
    retry: loadInitial,
    loadMore,
  };
}
