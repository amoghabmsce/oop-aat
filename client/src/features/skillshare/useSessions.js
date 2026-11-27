import { useState, useEffect, useCallback, useMemo } from 'react';
import { getUpcomingSessions, getSkillRequests, cancelSkillSession } from './api.js';

export function useSessions() {
  const [sessions, setSessions] = useState([]);
  const [pairings, setPairings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // 'all' | 'live' | 'upcoming' | 'past'

  // Load sessions and confirmed pairings
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [upcomingList, requestsData] = await Promise.all([
        getUpcomingSessions().catch(() => []),
        getSkillRequests().catch(() => ({ incoming: [], outgoing: [] })),
      ]);

      setSessions(Array.isArray(upcomingList) ? upcomingList : []);

      // Extract confirmed connections that don't have an active session yet
      const allConfirmed = [
        ...(requestsData?.incoming || []),
        ...(requestsData?.outgoing || []),
      ].filter((r) => r.status === 'confirmed');

      const unbookedPairings = allConfirmed
        .filter((r) => !r.session || r.session.status === 'cancelled')
        .map((r) => ({
          id: r.id,
          request: r,
          name: r.partner?.name || 'Peer Student',
          subject: r.postTitle || 'Skill Share',
          department: r.partner?.department || '',
          yearOfStudy: r.partner?.yearOfStudy || '',
          avatarUrl: r.partner?.avatarUrl || '',
          avatar: r.partner?.avatar || null,
        }));

      setPairings(unbookedPairings);
    } catch (err) {
      setError(err.message || 'Failed to load sessions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Derived filtered sessions
  const now = new Date();

  // Active / Live session (in progress: startAt <= now <= endAt)
  const activeSession = useMemo(() => {
    return sessions.find((s) => {
      const start = new Date(s.startAt);
      const end = new Date(s.endAt);
      return s.status === 'upcoming' && start <= now && end >= now;
    }) || null;
  }, [sessions, now]);

  // Filtered session list based on tab
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const start = new Date(s.startAt);
      const end = new Date(s.endAt);

      if (filter === 'live') {
        return s.status === 'upcoming' && start <= now && end >= now;
      }
      if (filter === 'upcoming') {
        return s.status === 'upcoming' && start > now;
      }
      if (filter === 'past') {
        return s.status === 'cancelled' || end < now || s.isCompleted;
      }
      return true; // 'all'
    });
  }, [sessions, filter, now]);

  // Counts for filter pills
  const counts = useMemo(() => {
    const liveCount = sessions.filter((s) => {
      const start = new Date(s.startAt);
      const end = new Date(s.endAt);
      return s.status === 'upcoming' && start <= now && end >= now;
    }).length;

    const upcomingCount = sessions.filter((s) => {
      const start = new Date(s.startAt);
      return s.status === 'upcoming' && start > now;
    }).length;

    const pastCount = sessions.filter((s) => {
      const end = new Date(s.endAt);
      return s.status === 'cancelled' || end < now || s.isCompleted;
    }).length;

    return {
      all: sessions.length,
      live: liveCount,
      upcoming: upcomingCount,
      past: pastCount,
    };
  }, [sessions, now]);

  // Cancel a session
  const cancelSession = async (id) => {
    await cancelSkillSession(id);
    await loadData();
  };

  return {
    sessions,
    filteredSessions,
    activeSession,
    pairings,
    loading,
    error,
    filter,
    setFilter,
    counts,
    cancelSession,
    refresh: loadData,
  };
}
