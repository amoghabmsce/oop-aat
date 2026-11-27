import { useCallback, useEffect, useRef, useState } from 'react';
import { feedService } from '../services/feed.js';

const POLL_INTERVAL = 30_000;
const MAX_POLL_INTERVAL = 5 * 60_000;

export function useFeed(filterInput, isEnabled = true) {
  const options =
    typeof filterInput === 'object' && filterInput !== null
      ? filterInput
      : { type: filterInput, enabled: isEnabled };
  const { type, department, enabled = true } = options;

  const [items, setItems] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [newPostCount, setNewPostCount] = useState(0);
  const [readyToPoll, setReadyToPoll] = useState(false);
  const latestCursorRef = useRef(null);
  const initialSinceRef = useRef(new Date().toISOString());

  const loadFirstPage = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      setError(null);
      setItems([]);
      setNextCursor(null);
      setReadyToPoll(false);
      return;
    }
    setLoading(true);
    setError(null);
    setItems([]);
    setNextCursor(null);
    setNewPostCount(0);
    setReadyToPoll(false);
    latestCursorRef.current = null;
    initialSinceRef.current = new Date().toISOString();
    try {
      const result = await feedService.list({ type, department, limit: 10 });
      setItems(result.items);
      setNextCursor(result.nextCursor);
      latestCursorRef.current = result.latestCursor;
      setReadyToPoll(true);
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, [enabled, type, department]);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError(null);
    try {
      const result = await feedService.list({ type, department, limit: 10, cursor: nextCursor });
      setItems((current) => [...current, ...result.items]);
      setNextCursor(result.nextCursor);
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, nextCursor, type, department]);

  const refresh = useCallback(async () => {
    await loadFirstPage();
  }, [loadFirstPage]);

  const deletePost = useCallback(async (postId) => {
    await feedService.remove(postId);
    setItems((current) => current.filter((post) => post.id !== postId));
  }, []);

  useEffect(() => {
    if (!readyToPoll || !enabled) return undefined;
    let timer;
    let stopped = false;
    let delay = POLL_INTERVAL;
    let lastPoll = 0;

    const clearTimer = () => {
      if (timer) window.clearTimeout(timer);
      timer = undefined;
    };

    const schedule = () => {
      clearTimer();
      if (stopped || document.visibilityState !== 'visible') return;
      timer = window.setTimeout(poll, delay);
    };

    const poll = async () => {
      if (stopped || document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastPoll < 1000) {
        schedule();
        return;
      }
      lastPoll = now;
      try {
        const result = await feedService.list({
          type,
          department,
          countOnly: true,
          cursor: latestCursorRef.current || undefined,
          since: latestCursorRef.current ? undefined : initialSinceRef.current,
        });
        setNewPostCount(result.count);
        setError(null);
        delay = POLL_INTERVAL;
      } catch (pollError) {
        setError(pollError);
        delay = Math.min(delay * 2, MAX_POLL_INTERVAL);
      }
      schedule();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        poll();
      } else {
        clearTimer();
      }
    };
    const onFocus = () => poll();

    schedule();
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onFocus);
    return () => {
      stopped = true;
      clearTimer();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onFocus);
    };
  }, [enabled, readyToPoll, type, department]);

  return {
    items,
    loading,
    loadingMore,
    error,
    nextCursor,
    newPostCount,
    loadMore,
    refresh,
    deletePost,
  };
}
