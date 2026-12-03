import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../components/Avatar.jsx';
import PastTeammatesSection from '../components/PastTeammatesSection.jsx';
import { fetchUpcomingSessions } from '../features/home/api.js';
import { usePastTeammates } from '../hooks/usePastTeammates.js';
import { formatSessionDateTime } from '../utils/date.js';
import { profilePath } from '../utils/profilePath.js';
import '../styles/tokens.css';
import '../styles/sessions.css';

export default function SessionsPage() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const pastTeammates = usePastTeammates();

  const loadSessions = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUpcomingSessions();
      setSessions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Sessions · Campus Connect';
    loadSessions();
  }, []);

  return (
    <div className="sessions-page">
      <header className="sessions-header">
        <div className="sessions-header__lead">
          <span className="sessions-eyebrow">CAMPUS CONNECT</span>
          <h1 className="text-page-title">Sessions</h1>
          <p className="sessions-subtitle">
            Your confirmed peer learning and mentoring sessions.
          </p>
        </div>
      </header>

      <main className="sessions-main-content">
        <section aria-labelledby="upcoming-sessions-heading">
          <div className="sessions-section__head">
            <h2 id="upcoming-sessions-heading" className="sessions-section__title">
              <span>Upcoming Sessions</span>
            </h2>
            <span className="sessions-section__meta">
              {sessions.length} {sessions.length === 1 ? 'Session' : 'Sessions'}
            </span>
          </div>

          {loading ? (
            <div className="sessions-empty" aria-busy="true">
              <p className="sessions-empty__copy">Loading upcoming sessions…</p>
            </div>
          ) : error ? (
            <div className="sessions-empty" role="alert">
              <p className="sessions-empty__title">Unable to load sessions</p>
              <p className="sessions-empty__copy">
                {error.message || 'There was a problem loading your sessions.'}
              </p>
              <button
                type="button"
                className="home-load-more-btn mt-3"
                onClick={loadSessions}
              >
                Retry
              </button>
            </div>
          ) : sessions.length > 0 ? (
            <div className="sessions-upcoming-list">
              {sessions.map((item) => (
                <article key={item.id} className="sessions-card">
                  <div className="sessions-card__top">
                    <div className="sessions-card__time">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                      <span className="sessions-card__time-primary">
                        {formatSessionDateTime(item.startAt)}
                      </span>
                    </div>
                    {item.viewerRole && (
                      <span className="sessions-badge--role sessions-badge--learning">
                        {item.viewerRole === 'teaching' ? 'Teaching' : 'Learning'}
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="sessions-card__title">{item.title}</h3>
                  </div>

                  <div className="sessions-person-box">
                    {item.with && (
                      <div className="sessions-person-box__left">
                        <Avatar
                          src={item.with.avatar}
                          name={item.with.name}
                          alt={item.with.name}
                        />
                        <div>
                          <div className="sessions-person-box__name">
                            <Link
                              to={profilePath(item.with)}
                              className="text-decoration-none"
                            >
                              with {item.with.name}
                            </Link>
                          </div>
                          <div className="sessions-person-box__meta">
                            {[item.with.department, item.with.year ? `Year ${item.with.year}` : '']
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="sessions-venue-box__info">
                      <span className="sessions-venue-box__room">
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        {item.place || 'Campus'}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="sessions-empty">
              <p className="sessions-empty__title">No upcoming sessions.</p>
              <p className="sessions-empty__copy">
                Connect with peers to schedule mutual learning sessions.
              </p>
              <Link to="/skills" className="home-load-more-btn mt-3">
                Browse Skill Share
              </Link>
            </div>
          )}
        </section>

        <PastTeammatesSection
          items={pastTeammates.items}
          nextCursor={pastTeammates.nextCursor}
          loading={pastTeammates.loading}
          loadingMore={pastTeammates.loadingMore}
          error={pastTeammates.error}
          searchQuery={pastTeammates.searchQuery}
          onSearchChange={pastTeammates.setSearchQuery}
          removingId={pastTeammates.removingId}
          onRetry={pastTeammates.reload}
          onLoadMore={pastTeammates.loadMore}
          onRemove={pastTeammates.removeEntry}
        />
      </main>
    </div>
  );
}
