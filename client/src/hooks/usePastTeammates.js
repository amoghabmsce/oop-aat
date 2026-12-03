import { useState, useEffect, useCallback } from 'react';
import { teammatesApi } from '../api/teammatesApi.js';

/**
 * State hook for the Past Teammates section on the Sessions page.
 */
export function usePastTeammates() {
  const [items, setItems] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [removingId, setRemovingId] = useState(null);

  const loadInitial = useCallback(async (q) => {
    setLoading(true);
    setError(null);
    try {
      const data = await teammatesApi.fetchPastTeammates({ limit: 10, q });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setNextCursor(data?.nextCursor || null);
    } catch (err) {
      setError(err);
      setItems([]);
      setNextCursor(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadInitial(searchQuery);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, loadInitial]);

  const reload = useCallback(() => {
    loadInitial(searchQuery);
  }, [loadInitial, searchQuery]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError(null);
    try {
      const data = await teammatesApi.fetchPastTeammates({
        cursor: nextCursor,
        limit: 10,
        q: searchQuery,
      });
      const more = Array.isArray(data?.items) ? data.items : [];
      setItems((prev) => [...prev, ...more]);
      setNextCursor(data?.nextCursor || null);
    } catch (err) {
      setError(err);
    } finally {
      setLoadingMore(false);
    }
  }, [nextCursor, loadingMore, searchQuery]);

  const removeEntry = useCallback(async (id) => {
    setRemovingId(id);
    try {
      await teammatesApi.deletePastTeammateEntry(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      return true;
    } catch (err) {
      setError(err);
      return false;
    } finally {
      setRemovingId(null);
    }
  }, []);

  return {
    items,
    nextCursor,
    loading,
    loadingMore,
    error,
    searchQuery,
    setSearchQuery,
    removingId,
    reload,
    loadMore,
    removeEntry,
  };
}
