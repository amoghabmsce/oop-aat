import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchHomeSessions } from '../features/home/api.js';
import { formatSessionDateTime } from '../utils/date.js';
import { useAuth } from '../hooks/useAuth.js';

export default function HomeUpcomingSessions({ currentUserId }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setLoading(false);
      setSessions([]);
      return;
    }

    let cancelled = false;
    async function loadSessions() {
      setLoading(true);
      setError(null);
      try {
        const list = await fetchHomeSessions();
        if (!cancelled) {
          setSessions(Array.isArray(list) ? list : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err);
          setSessions([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSessions();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, authLoading]);

  const firstSession = sessions.length > 0 ? sessions[0] : null;

  return (
    <div className="home-rail-card">
      <div className="home-rail-header">
        <h3 className="home-rail-title">
          <svg
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="17" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          <span>Your Upcoming Sessions</span>
        </h3>
        <Link to="/sessions" className="home-rail-link">
          View all
        </Link>
      </div>

      {loading ? (
        <div className="home-mini-session-skeleton" aria-busy="true">
          <div className="home-skeleton-line" style={{ width: '60%' }} />
          <div className="home-skeleton-line" style={{ width: '85%' }} />
        </div>
      ) : error ? (
        <div className="home-empty-card p-3">
          <p className="home-empty-desc text-muted-strong">Unable to load sessions.</p>
        </div>
      ) : firstSession ? (
        <div className="home-mini-session-card">
          <div className="home-mini-session-top">
            <span className="home-mini-session-time">
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 3" />
              </svg>
              {formatSessionDateTime(firstSession.startAt)}
            </span>
            {firstSession.viewerRole && (
              <span className="home-badge-session-role">
                {firstSession.viewerRole === 'teaching' ? 'Teaching' : 'Learning'}
              </span>
            )}
          </div>

          <div className="home-mini-session-body">
            <h4 className="home-mini-session-title">{firstSession.title}</h4>
            {firstSession.with && (
              <p className="home-mini-session-partner">
                with {firstSession.with.name}
              </p>
            )}
          </div>

          <div className="home-mini-session-footer">
            <span className="home-mini-session-location">
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              {firstSession.place || 'Campus'}
            </span>
            <Link to="/sessions" className="home-mini-btn">
              Details
            </Link>
          </div>
        </div>
      ) : (
        <div className="home-empty-card p-4">
          <p className="home-empty-desc text-muted-strong">No upcoming sessions.</p>
          <Link to="/skills" className="home-load-more-btn mt-2">
            Browse Skill Share
          </Link>
        </div>
      )}
    </div>
  );
}
