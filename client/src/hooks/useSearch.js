import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { searchApi } from '../api/searchApi.js';

/**
 * State hook for the Search page with 300ms debounce, stale-request cancellation,
 * URL query sync (?q=&type=&kind=&openOnly=), and cursor pagination.
 */
export function useSearch() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQ = searchParams.get('q') || '';
  const urlType = ['all', 'people', 'posts'].includes(searchParams.get('type'))
    ? searchParams.get('type')
    : 'all';
  const urlKind = ['all', 'skills', 'teams'].includes(searchParams.get('kind'))
    ? searchParams.get('kind')
    : 'all';
  const urlOpenOnly = searchParams.get('openOnly') === 'true';

  const [inputQuery, setInputQuery] = useState(urlQ);
  const [debouncedQ, setDebouncedQ] = useState(urlQ.trim());
  const [people, setPeople] = useState([]);
  const [posts, setPosts] = useState([]);
  const [hasMorePeople, setHasMorePeople] = useState(false);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => {
    setInputQuery(urlQ);
    setDebouncedQ(urlQ.trim());
  }, [urlQ]);

  // 300ms debounce when typing inside the Search page
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = inputQuery.trim();
      setDebouncedQ(trimmed);
      if (trimmed !== urlQ.trim()) {
        const next = new URLSearchParams(searchParams);
        if (trimmed) next.set('q', trimmed);
        else next.delete('q');
        setSearchParams(next, { replace: true });
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [inputQuery]);

  const updateFilter = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams);
      if (patch.type !== undefined) {
        if (patch.type === 'all') next.delete('type');
        else next.set('type', patch.type);
      }
      if (patch.kind !== undefined) {
        if (patch.kind === 'all') next.delete('kind');
        else next.set('kind', patch.kind);
      }
      if (patch.openOnly !== undefined) {
        if (patch.openOnly) next.set('openOnly', 'true');
        else next.delete('openOnly');
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const runInitial = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();

    if (debouncedQ.length < 2) {
      setPeople([]);
      setPosts([]);
      setHasMorePeople(false);
      setHasMorePosts(false);
      setNextCursor(null);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);

    try {
      const data = await searchApi.searchCampus(
        {
          q: debouncedQ,
          type: urlType,
          kind: urlKind,
          openOnly: urlOpenOnly,
          limit: 10,
        },
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      setPeople(Array.isArray(data?.people) ? data.people : []);
      setPosts(Array.isArray(data?.posts) ? data.posts : []);
      setHasMorePeople(Boolean(data?.hasMorePeople));
      setHasMorePosts(Boolean(data?.hasMorePosts));
      setNextCursor(data?.nextCursor || null);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setError(err);
      setPeople([]);
      setPosts([]);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [debouncedQ, urlType, urlKind, urlOpenOnly]);

  useEffect(() => {
    runInitial();
    return () => abortRef.current?.abort();
  }, [runInitial]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore || debouncedQ.length < 2) return;
    setLoadingMore(true);
    try {
      const data = await searchApi.searchCampus({
        q: debouncedQ,
        type: urlType,
        kind: urlKind,
        openOnly: urlOpenOnly,
        cursor: nextCursor,
        limit: 10,
      });
      if (urlType === 'people') {
        setPeople((prev) => [...prev, ...(data?.people || [])]);
      } else if (urlType === 'posts') {
        setPosts((prev) => [...prev, ...(data?.posts || [])]);
      }
      setHasMorePeople(Boolean(data?.hasMorePeople));
      setHasMorePosts(Boolean(data?.hasMorePosts));
      setNextCursor(data?.nextCursor || null);
    } catch (err) {
      setError(err);
    } finally {
      setLoadingMore(false);
    }
  }, [nextCursor, loadingMore, debouncedQ, urlType, urlKind, urlOpenOnly]);

  return {
    inputQuery,
    setInputQuery,
    query: debouncedQ,
    type: urlType,
    kind: urlKind,
    openOnly: urlOpenOnly,
    updateFilter,
    people,
    posts,
    hasMorePeople,
    hasMorePosts,
    nextCursor,
    loading,
    loadingMore,
    error,
    retry: runInitial,
    loadMore,
  };
}
