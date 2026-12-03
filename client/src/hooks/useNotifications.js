import { useCallback, useEffect, useRef, useState } from 'react';
import { notificationsApi } from '../api/notificationsApi.js';

const POLL_INTERVAL_MS = 45000;

export function sortDropdownNotifications(items = []) {
  return [...items].sort((a, b) => {
    const aUnreadImp = !a.read && a.priority === 'important' ? 1 : 0;
    const bUnreadImp = !b.read && b.priority === 'important' ? 1 : 0;
    if (aUnreadImp !== bUnreadImp) return bUnreadImp - aUnreadImp;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function useNotifications({
  enabled = true,
  poll = true,
  initialFilter = 'all',
  pageSize = 10,
} = {}) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [importantCount, setImportantCount] = useState(0);

  const [dropdownItems, setDropdownItems] = useState([]);
  const [dropdownLoading, setDropdownLoading] = useState(false);
  const [dropdownError, setDropdownError] = useState('');

  const [items, setItems] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [filter, setFilter] = useState(initialFilter);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const timerRef = useRef(null);
  const lastFetchedRef = useRef(0);

  const refreshUnreadCount = useCallback(async () => {
    if (!enabled || document.visibilityState === 'hidden') return;
    try {
      const data = await notificationsApi.getUnreadCount();
      if (data) {
        setUnreadCount(data.count ?? 0);
        setImportantCount(data.importantCount ?? 0);
      }
      lastFetchedRef.current = Date.now();
    } catch {
      // Silent background poll failure
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !poll) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    refreshUnreadCount();
    timerRef.current = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshUnreadCount();
      }
    }, POLL_INTERVAL_MS);

    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        if (Date.now() - lastFetchedRef.current > 5000) {
          refreshUnreadCount();
        }
      }
    };

    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
    };
  }, [enabled, poll, refreshUnreadCount]);

  const loadDropdown = useCallback(async () => {
    if (!enabled) return;
    setDropdownLoading(true);
    setDropdownError('');
    try {
      const data = await notificationsApi.list({ limit: 8, filter: 'all' });
      setDropdownItems(sortDropdownNotifications(data?.items || []));
    } catch (err) {
      setDropdownError(err?.message || 'Could not load notifications.');
    } finally {
      setDropdownLoading(false);
    }
  }, [enabled]);

  const loadList = useCallback(
    async ({ targetFilter = filter, cursor = null, append = false } = {}) => {
      if (!enabled) return;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError('');
      try {
        const data = await notificationsApi.list({
          limit: pageSize,
          cursor,
          filter: targetFilter,
        });
        const nextItems = data?.items || [];
        setItems((prev) => (append ? [...prev, ...nextItems] : nextItems));
        setNextCursor(data?.nextCursor || null);
      } catch (err) {
        setError(err?.message || 'Failed to load notifications.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [enabled, filter, pageSize]
  );

  const changeFilter = useCallback(
    (nextFilter) => {
      setFilter(nextFilter);
      loadList({ targetFilter: nextFilter, cursor: null, append: false });
    },
    [loadList]
  );

  const loadMore = useCallback(() => {
    if (!nextCursor || loadingMore) return;
    loadList({ targetFilter: filter, cursor: nextCursor, append: true });
  }, [filter, loadList, loadingMore, nextCursor]);

  const markRead = useCallback(
    async (id) => {
      const prevItems = items;
      const prevDropdown = dropdownItems;
      const prevUnread = unreadCount;
      const prevImportant = importantCount;

      const target =
        items.find((i) => i.id === id) || dropdownItems.find((i) => i.id === id);
      const wasUnread = target && !target.read;
      const wasImportant = target && target.priority === 'important';
      const nowIso = new Date().toISOString();

      setItems((curr) =>
        curr.map((i) => (i.id === id ? { ...i, read: true, readAt: nowIso } : i))
      );
      setDropdownItems((curr) =>
        sortDropdownNotifications(
          curr.map((i) => (i.id === id ? { ...i, read: true, readAt: nowIso } : i))
        )
      );
      if (wasUnread) {
        setUnreadCount((c) => Math.max(0, c - 1));
        if (wasImportant) setImportantCount((c) => Math.max(0, c - 1));
      }

      try {
        const data = await notificationsApi.markRead(id);
        if (typeof data?.unreadCount === 'number') setUnreadCount(data.unreadCount);
        if (typeof data?.importantCount === 'number') {
          setImportantCount(data.importantCount);
        }
      } catch {
        setItems(prevItems);
        setDropdownItems(prevDropdown);
        setUnreadCount(prevUnread);
        setImportantCount(prevImportant);
      }
    },
    [dropdownItems, importantCount, items, unreadCount]
  );

  const markAllRead = useCallback(async () => {
    const prevItems = items;
    const prevDropdown = dropdownItems;
    const prevUnread = unreadCount;
    const prevImportant = importantCount;
    const nowIso = new Date().toISOString();

    setItems((curr) => curr.map((i) => ({ ...i, read: true, readAt: nowIso })));
    setDropdownItems((curr) =>
      sortDropdownNotifications(curr.map((i) => ({ ...i, read: true, readAt: nowIso })))
    );
    setUnreadCount(0);
    setImportantCount(0);

    try {
      await notificationsApi.markAllRead();
    } catch {
      setItems(prevItems);
      setDropdownItems(prevDropdown);
      setUnreadCount(prevUnread);
      setImportantCount(prevImportant);
    }
  }, [dropdownItems, importantCount, items, unreadCount]);

  const deleteNotification = useCallback(
    async (id) => {
      const prevItems = items;
      const prevDropdown = dropdownItems;
      const prevUnread = unreadCount;
      const prevImportant = importantCount;

      const target =
        items.find((i) => i.id === id) || dropdownItems.find((i) => i.id === id);

      setItems((curr) => curr.filter((i) => i.id !== id));
      setDropdownItems((curr) => curr.filter((i) => i.id !== id));
      if (target && !target.read) {
        setUnreadCount((c) => Math.max(0, c - 1));
        if (target.priority === 'important') {
          setImportantCount((c) => Math.max(0, c - 1));
        }
      }

      try {
        const data = await notificationsApi.remove(id);
        if (typeof data?.unreadCount === 'number') setUnreadCount(data.unreadCount);
        if (typeof data?.importantCount === 'number') {
          setImportantCount(data.importantCount);
        }
      } catch {
        setItems(prevItems);
        setDropdownItems(prevDropdown);
        setUnreadCount(prevUnread);
        setImportantCount(prevImportant);
      }
    },
    [dropdownItems, importantCount, items, unreadCount]
  );

  return {
    unreadCount,
    importantCount,
    dropdownItems,
    dropdownLoading,
    dropdownError,
    items,
    nextCursor,
    filter,
    loading,
    loadingMore,
    error,
    refreshUnreadCount,
    loadDropdown,
    loadList,
    changeFilter,
    loadMore,
    markRead,
    markAllRead,
    deleteNotification,
  };
}
