import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchFeed } from './api.js';
import { useAuth } from '../../hooks/useAuth.js';

export function useHomeFeed() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // 1. Read URL filter state
  const type = searchParams.get('type') || 'all';
  const department = searchParams.get('department') || '';
  const openOnly = searchParams.get('openOnly') !== 'false';
  const endingSoon = searchParams.get('endingSoon') === 'true';
  const sort = searchParams.get('sort') === 'latest' ? 'latest' : 'recommended';
  const isCopilotFiltered = searchParams.get('copilot') === '1';

  // 2. Feed states
  const [items, setItems] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [asOf, setAsOf] = useState(null);
  const [viewer, setViewer] = useState({
    teamCount: 0,
    skillPendingCount: 0,
    teamLimitReached: false,
    skillLimitReached: false,
  });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const activeAsOfRef = useRef(null);

  // 3. Update URL search params cleanly
  const setFilters = useCallback(
    (newFilters) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (newFilters.type !== undefined) {
            if (newFilters.type && newFilters.type !== 'all') {
              next.set('type', newFilters.type);
            } else {
              next.delete('type');
            }
          }
          if (newFilters.department !== undefined) {
            if (newFilters.department) {
              next.set('department', newFilters.department);
            } else {
              next.delete('department');
            }
          }
          if (newFilters.openOnly !== undefined) {
            if (!newFilters.openOnly) {
              next.set('openOnly', 'false');
            } else {
              next.delete('openOnly');
            }
          }
          if (newFilters.endingSoon !== undefined) {
            if (newFilters.endingSoon) {
              next.set('endingSoon', 'true');
            } else {
              next.delete('endingSoon');
            }
          }
          if (newFilters.sort !== undefined) {
            if (newFilters.sort && newFilters.sort !== 'recommended') {
              next.set('sort', newFilters.sort);
            } else {
              next.delete('sort');
            }
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const resetFilters = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams();
        return next;
      },
      { replace: true }
    );
  }, [setSearchParams]);

  // 4. Load First Page
  const loadFirstPage = useCallback(
    async (isManualRefresh = false) => {
      if (authLoading) return { success: false };
      if (!isAuthenticated) {
        setLoading(false);
        setItems([]);
        return { success: false };
      }
      if (!isManualRefresh) {
        setLoading(true);
        setError(null);
      }
      try {
        const result = await fetchFeed({
          type,
          department: department || undefined,
          openOnly,
          endingSoon,
          sort,
          limit: 10,
        });

        setItems(result.items || []);
        setNextCursor(result.nextCursor || null);
        setAsOf(result.asOf || null);
        activeAsOfRef.current = result.asOf || null;
        if (result.viewer) {
          setViewer(result.viewer);
        }
        setError(null);
        return { success: true };
      } catch (err) {
        if (!isManualRefresh || items.length === 0) {
          setError(err);
        }
        if (import.meta.env.DEV) {
          console.error('[useHomeFeed error]:', err);
        }
        return { success: false, error: err };
      } finally {
        setLoading(false);
      }
    },
    [type, department, openOnly, endingSoon, sort, items.length]
  );

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      loadFirstPage(false);
    }
  }, [
    type,
    department,
    openOnly,
    endingSoon,
    sort,
    isAuthenticated,
    authLoading,
    loadFirstPage,
  ]);

  // 5. Load More via Cursor
  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const result = await fetchFeed({
        type,
        department: department || undefined,
        openOnly,
        endingSoon,
        sort,
        limit: 10,
        cursor: nextCursor,
      });

      setItems((prev) => [...prev, ...(result.items || [])]);
      setNextCursor(result.nextCursor || null);
      if (result.viewer) {
        setViewer(result.viewer);
      }
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('[useHomeFeed loadMore error]:', err);
      }
    } finally {
      setLoadingMore(false);
    }
  }, [nextCursor, loadingMore, type, department, openOnly, endingSoon, sort]);

  // 6. Refresh
  const refresh = useCallback(async () => {
    return await loadFirstPage(items.length > 0);
  }, [loadFirstPage, items.length]);

  // 7. In-place card mutation helpers
  const updateItem = useCallback((postId, updates) => {
    setItems((prev) =>
      prev.map((item) =>
        String(item.id) === String(postId) ? { ...item, ...updates } : item
      )
    );
  }, []);

  const removeItem = useCallback((postId) => {
    setItems((prev) => prev.filter((item) => String(item.id) !== String(postId)));
  }, []);

  return {
    items,
    nextCursor,
    asOf,
    viewer,
    loading,
    loadingMore,
    error,
    filters: { type, department, openOnly, endingSoon, sort },
    isCopilotFiltered,
    setFilters,
    resetFilters,
    loadMore,
    refresh,
    updateItem,
    removeItem,
  };
}
