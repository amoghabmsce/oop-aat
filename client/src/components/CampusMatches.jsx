import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import { profilePath } from '../utils/profilePath.js';
import { fetchHomeSuggestions, dismissSuggestion } from '../features/home/api.js';
import { useAuth } from '../hooks/useAuth.js';

export default function CampusMatches() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [suggestions, setSuggestions] = useState([]);
  const [emptyReason, setEmptyReason] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadSuggestions = async () => {
    try {
      const data = await fetchHomeSuggestions();
      setSuggestions(data.suggestions || []);
      setEmptyReason(data.emptyReason || null);
      setError(null);
    } catch (err) {
      setError(err);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setLoading(false);
      setSuggestions([]);
      return;
    }
    loadSuggestions();
  }, [isAuthenticated, authLoading]);

  const handleDismiss = async (userId, userName) => {
    // Optimistically remove from list
    setSuggestions((prev) => prev.filter((s) => s?.user?.id !== userId));
    try {
      await dismissSuggestion(userId);
      // Fetch fresh suggestions to maintain top 3 count
      loadSuggestions();
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('[Dismiss error]:', err);
      }
    }
  };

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
            <path d="M16 11V7a4 4 0 0 0-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          <span>People You May Connect With</span>
        </h3>
      </div>

      {loading ? (
        <div className="home-mini-session-skeleton" aria-busy="true">
          <div className="home-skeleton-line" style={{ width: '50%' }} />
          <div className="home-skeleton-line" style={{ width: '75%' }} />
        </div>
      ) : error ? (
        <div className="home-empty-card p-3">
          <p className="home-empty-desc text-muted-strong">Unable to load suggestions.</p>
        </div>
      ) : suggestions.length > 0 ? (
        <div className="home-matches-list">
          {suggestions.map(({ user, reason }) => {
            const subtitle = [user.department, user.year ? `Year ${user.year}` : '']
              .filter(Boolean)
              .join(' · ');

            return (
              <div key={user.id} className="home-match-item">
                <div className="home-match-left">
                  <Avatar
                    src={user.avatar}
                    name={user.name}
                    alt={user.name}
                    className="home-match-avatar"
                  />
                  <div className="home-match-info">
                    <span className="home-match-name">{user.name}</span>
                    <span className="home-match-reason">
                      <svg
                        viewBox="0 0 24 24"
                        width="14"
                        height="14"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        aria-hidden="true"
                      >
                        <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83" />
                      </svg>
                      {reason}
                    </span>
                    {subtitle && <span className="home-match-dept">{subtitle}</span>}
                  </div>
                </div>

                <div className="home-match-actions d-flex align-items-center gap-2">
                  <Link
                    to={profilePath(user)}
                    className="home-match-action-btn"
                    aria-label={`View profile for ${user.name}`}
                  >
                    View Profile
                  </Link>
                  <button
                    type="button"
                    className="home-match-dismiss-btn"
                    style={{
                      minWidth: '44px',
                      minHeight: '44px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-muted-strong, #5B7270)',
                    }}
                    onClick={() => handleDismiss(user.id, user.name)}
                    aria-label={`Dismiss suggestion for ${user.name}`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="16"
                      height="16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : emptyReason === 'no_skills' ? (
        <div className="home-empty-card p-4">
          <p className="home-empty-desc text-muted-strong">
            Add skills to your profile to get suggestions.
          </p>
          <Link to="/profile/edit#skills" className="home-load-more-btn mt-2">
            Add skills
          </Link>
        </div>
      ) : (
        <div className="home-empty-card p-4">
          <p className="home-empty-desc text-muted-strong">
            No suggestions yet. Check back later.
          </p>
        </div>
      )}
    </div>
  );
}
