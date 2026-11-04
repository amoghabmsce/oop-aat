import { useState, useEffect, useCallback } from 'react';
import * as api from './api.js';

export function useSkillPosts(filters = {}) {
  const [data, setData] = useState({ posts: [], limitReached: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getSkillPosts(filters);
      setData({
        posts: res?.posts || [],
        limitReached: Boolean(res?.limitReached),
      });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [filters.q, filters.category, filters.type]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  return {
    posts: data.posts,
    limitReached: data.limitReached,
    loading,
    error,
    refetch: fetchPosts,
  };
}

export function useSkillPost(id) {
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPost = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const res = await api.getSkillPost(id);
      setPost(res);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPost();
  }, [fetchPost]);

  return { post, loading, error, refetch: fetchPost, setPost };
}

export function usePendingCount() {
  const [count, setCount] = useState(0);

  const fetchCount = useCallback(async () => {
    try {
      const res = await api.getPendingRequestCount();
      setCount(res || 0);
    } catch {
      // Non-critical badge counter
    }
  }, []);

  useEffect(() => {
    fetchCount();
  }, [fetchCount]);

  return { count, refetch: fetchCount };
}

export function useSkillRequests() {
  const [data, setData] = useState({ incoming: [], outgoing: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getSkillRequests();
      setData({
        incoming: res?.incoming || [],
        outgoing: res?.outgoing || [],
      });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  return {
    incoming: data.incoming,
    outgoing: data.outgoing,
    loading,
    error,
    refetch: fetchRequests,
    setData,
  };
}

export function useUpcomingSessions() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchSessions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getUpcomingSessions();
      setSessions(res || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  return { sessions, loading, error, refetch: fetchSessions, setSessions };
}

