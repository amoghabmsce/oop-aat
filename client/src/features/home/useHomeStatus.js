import { useState, useEffect, useRef, useCallback } from 'react';
import { fetchHomeStatus } from './api.js';

const BASE_INTERVAL_MS = 30000; // 30 seconds
const MAX_INTERVAL_MS = 120000; // 2 minutes

export function useHomeStatus(options = {}) {
  const opts = options || {};
  const {
    since,
    type,
    department,
    openOnly,
    endingSoon,
    enabled = true,
  } = opts;

  const isEnabled = Boolean(options && enabled !== false);

  const [unreadCount, setUnreadCount] = useState(0);
  const [notice, setNotice] = useState(null);
  const [newPostsCount, setNewPostsCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const backoffRef = useRef(BASE_INTERVAL_MS);
  const timerRef = useRef(null);
  const lastFetchedRef = useRef(0);

  const filterParamsRef = useRef({ since, type, department, openOnly, endingSoon });
  useEffect(() => {
    filterParamsRef.current = { since, type, department, openOnly, endingSoon };
  }, [since, type, department, openOnly, endingSoon]);

  const scheduleNext = useCallback((delayMs) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!isEnabled) return;
    timerRef.current = setTimeout(() => {
      loadStatus();
    }, delayMs);
  }, [isEnabled]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadStatus = useCallback(async () => {
    // Only poll if enabled and tab is visible
    if (!isEnabled || document.visibilityState === 'hidden') return;

    try {
      setLoading(true);
      const data = await fetchHomeStatus(filterParamsRef.current);
      if (data) {
        setUnreadCount(data.unreadCount ?? 0);
        setNotice(data.notice ?? null);
        setNewPostsCount(data.newPostsCount ?? 0);
      }
      lastFetchedRef.current = Date.now();
      backoffRef.current = BASE_INTERVAL_MS; // reset on success
    } catch {
      // Exponential backoff up to MAX_INTERVAL_MS
      backoffRef.current = Math.min(backoffRef.current * 2, MAX_INTERVAL_MS);
    } finally {
      setLoading(false);
      scheduleNext(backoffRef.current);
    }
  }, [isEnabled, scheduleNext]);

  const refetch = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!isEnabled) return Promise.resolve();
    return loadStatus();
  }, [isEnabled, loadStatus]);

  useEffect(() => {
    if (!isEnabled) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }

    // Initial fetch
    loadStatus();

    const handleVisibilityOrFocus = () => {
      if (!isEnabled) return;
      if (document.visibilityState === 'visible') {
        const elapsed = Date.now() - lastFetchedRef.current;
        if (elapsed > 5000) {
          if (timerRef.current) clearTimeout(timerRef.current);
          loadStatus();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [isEnabled, loadStatus]);

  return {
    unreadCount,
    notice,
    newPostsCount,
    loading,
    refetch,
  };
}
