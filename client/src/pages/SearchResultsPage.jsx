import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { searchCampus } from '../features/home/api.js';
import Avatar from '../components/Avatar.jsx';
import { formatRelativeTime } from '../utils/date.js';

export default function SearchResultsPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const trimmed = query.trim();

  const [results, setResults] = useState({ people: [], teams: [], skills: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    document.title = trimmed ? `Search: "${trimmed}" · Campus Connect` : 'Search · Campus Connect';
  }, [trimmed]);

  const runSearch = useCallback(async () => {
    if (trimmed.length < 2) {
      setResults({ people: [], teams: [], skills: [] });
      setLoading(false);
      setError(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await searchCampus(trimmed);
      setResults(res || { people: [], teams: [], skills: [] });
    } catch (err) {
      setError(err.message || 'Failed to perform search');
    } finally {
      setLoading(false);
    }
  }, [trimmed]);

  useEffect(() => {
    runSearch();
  }, [runSearch]);

  const totalResults =
    (results.people?.length || 0) +
    (results.teams?.length || 0) +
    (results.skills?.length || 0);

  return (
    <div className="home-container" style={{ maxWidth: '960px', margin: '0 auto' }}>
      <header className="home-page-header">
        <div className="home-header-titles">
          <span className="home-eyebrow">CAMPUS SEARCH</span>
          <h1 className="text-page-title">
            {trimmed ? `Results for "${trimmed}"` : 'Search Campus'}
          </h1>
        </div>
      </header>

      {trimmed.length < 2 ? (
        <div className="home-empty-card">
          <svg viewBox="0 0 24 24" className="home-empty-icon" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <h3 className="home-empty-title">Type at least 2 characters</h3>
          <p className="home-empty-desc">
            Search for fellow students, skills you want to learn or share, or teams looking for members.
          </p>
        </div>
      ) : loading ? (
        <div className="home-stream" aria-busy="true" aria-label="Searching campus directory">
          {[1, 2, 3].map((n) => (
            <div key={n} className="home-feed-card" style={{ opacity: 0.6, padding: 'var(--space-4)' }}>
              <div className="home-skeleton-line" style={{ width: '40%' }} />
              <div className="home-skeleton-line" style={{ width: '80%', marginTop: 'var(--space-2)' }} />
              <div className="home-skeleton-line" style={{ width: '60%', marginTop: 'var(--space-2)' }} />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="home-empty-card" role="alert">
          <svg viewBox="0 0 24 24" className="home-empty-icon" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <h3 className="home-empty-title">Search failed</h3>
          <p className="home-empty-desc">{error}</p>
          <button type="button" className="home-load-more-btn" onClick={runSearch}>
            Retry
          </button>
        </div>
      ) : totalResults === 0 ? (
        <div className="home-empty-card">
          <svg viewBox="0 0 24 24" className="home-empty-icon" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <h3 className="home-empty-title">No results found</h3>
          <p className="home-empty-desc">
            No students, teams, or skill posts matched "{trimmed}". Try searching by department or specific skills like "React" or "Python".
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {/* People Section */}
          {results.people?.length > 0 && (
            <section aria-labelledby="search-people-heading">
              <h2
                id="search-people-heading"
                style={{
                  fontSize: 'var(--font-size-md)',
                  fontWeight: 600,
                  color: 'var(--atlas-text)',
                  marginBottom: 'var(--space-3)',
                }}
              >
                People ({results.people.length})
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-3)' }}>
                {results.people.map((person) => (
                  <div
                    key={person.id}
                    className="home-feed-card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 'var(--space-3)',
                      padding: 'var(--space-4)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                      <Avatar src={person.avatar} name={person.name} size={44} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h3
                          style={{
                            margin: 0,
                            fontSize: 'var(--font-size-sm)',
                            fontWeight: 600,
                            color: 'var(--atlas-text)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {person.name}
                        </h3>
                        <p
                          style={{
                            margin: 0,
                            fontSize: 'var(--font-size-xs)',
                            color: 'var(--atlas-text-muted-strong)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {[person.department, person.year].filter(Boolean).join(' • ')}
                        </p>
                      </div>
                    </div>

                    {((person.skillsITeach?.length || 0) > 0 || (person.skillsIWantToLearn?.length || 0) > 0) && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-1)' }}>
                        {(person.skillsITeach || []).slice(0, 3).map((s, idx) => (
                          <span
                            key={idx}
                            style={{
                              fontSize: 'var(--font-size-xs)',
                              padding: '2px 8px',
                              borderRadius: 'var(--radius-full)',
                              backgroundColor: 'var(--atlas-soft-green)',
                              color: 'var(--atlas-primary)',
                              fontWeight: 500,
                            }}
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}

                    <div style={{ marginTop: 'auto', paddingTop: 'var(--space-2)' }}>
                      <Link
                        to={`/profile/${person.id}`}
                        className="home-match-connect-btn"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '100%',
                          minHeight: '40px',
                          textDecoration: 'none',
                          boxSizing: 'border-box',
                        }}
                      >
                        View profile
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Team Requests Section */}
          {results.teams?.length > 0 && (
            <section aria-labelledby="search-teams-heading">
              <h2
                id="search-teams-heading"
                style={{
                  fontSize: 'var(--font-size-md)',
                  fontWeight: 600,
                  color: 'var(--atlas-text)',
                  marginBottom: 'var(--space-3)',
                }}
              >
                Team Requests ({results.teams.length})
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                {results.teams.map((team) => (
                  <div key={team.id} className="home-feed-card" style={{ padding: 'var(--space-4)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--space-3)' }}>
                      <div>
                        {team.eventName && (
                          <span
                            style={{
                              fontSize: 'var(--font-size-xs)',
                              fontWeight: 600,
                              color: 'var(--atlas-primary)',
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                              display: 'block',
                              marginBottom: 'var(--space-1)',
                            }}
                          >
                            {team.eventName}
                          </span>
                        )}
                        <h3
                          style={{
                            margin: 0,
                            fontSize: 'var(--font-size-md)',
                            fontWeight: 600,
                            color: 'var(--atlas-text)',
                          }}
                        >
                          {team.title}
                        </h3>
                        <p
                          style={{
                            margin: 'var(--space-2) 0',
                            fontSize: 'var(--font-size-sm)',
                            color: 'var(--atlas-text-muted-strong)',
                            lineHeight: 'var(--line-height-base)',
                          }}
                        >
                          {team.description}
                        </p>
                      </div>
                      <Link
                        to={`/find-teammates/${team.id}`}
                        className="home-match-connect-btn"
                        style={{
                          flexShrink: 0,
                          minHeight: '40px',
                          padding: '0 var(--space-4)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          textDecoration: 'none',
                        }}
                      >
                        View details
                      </Link>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginTop: 'var(--space-3)',
                        paddingTop: 'var(--space-2)',
                        borderTop: '1px solid var(--atlas-border)',
                        fontSize: 'var(--font-size-xs)',
                        color: 'var(--atlas-text-muted-strong)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <Avatar src={team.author.avatar} name={team.author.name} size={24} />
                        <span>{team.author.name}</span>
                        <span>•</span>
                        <span>{team.memberCount} of {team.teamSize} members</span>
                      </div>
                      <span>{formatRelativeTime(team.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Skill Posts Section */}
          {results.skills?.length > 0 && (
            <section aria-labelledby="search-skills-heading">
              <h2
                id="search-skills-heading"
                style={{
                  fontSize: 'var(--font-size-md)',
                  fontWeight: 600,
                  color: 'var(--atlas-text)',
                  marginBottom: 'var(--space-3)',
                }}
              >
                Skill Posts ({results.skills.length})
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                {results.skills.map((skill) => (
                  <div key={skill.id} className="home-feed-card" style={{ padding: 'var(--space-4)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--space-3)' }}>
                      <div>
                        <span
                          style={{
                            fontSize: 'var(--font-size-xs)',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 'var(--radius-full)',
                            backgroundColor:
                              skill.type === 'teach'
                                ? 'var(--atlas-soft-green)'
                                : 'var(--atlas-sky-surface)',
                            color: 'var(--atlas-primary)',
                            display: 'inline-block',
                            marginBottom: 'var(--space-2)',
                          }}
                        >
                          {skill.type === 'teach' ? 'Teaching' : 'Learning'}
                        </span>
                        <h3
                          style={{
                            margin: 0,
                            fontSize: 'var(--font-size-md)',
                            fontWeight: 600,
                            color: 'var(--atlas-text)',
                          }}
                        >
                          {skill.title}
                        </h3>
                        <p
                          style={{
                            margin: 'var(--space-2) 0',
                            fontSize: 'var(--font-size-sm)',
                            color: 'var(--atlas-text-muted-strong)',
                            lineHeight: 'var(--line-height-base)',
                          }}
                        >
                          {skill.description}
                        </p>
                        {skill.tags?.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-1)', marginTop: 'var(--space-2)' }}>
                            {skill.tags.map((tag, idx) => (
                              <span
                                key={idx}
                                style={{
                                  fontSize: 'var(--font-size-xs)',
                                  padding: '2px 8px',
                                  borderRadius: 'var(--radius-full)',
                                  backgroundColor: 'var(--atlas-bg)',
                                  color: 'var(--atlas-text-muted-strong)',
                                }}
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <Link
                        to={`/skills/${skill.id}`}
                        className="home-match-connect-btn"
                        style={{
                          flexShrink: 0,
                          minHeight: '40px',
                          padding: '0 var(--space-4)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          textDecoration: 'none',
                        }}
                      >
                        View details
                      </Link>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginTop: 'var(--space-3)',
                        paddingTop: 'var(--space-2)',
                        borderTop: '1px solid var(--atlas-border)',
                        fontSize: 'var(--font-size-xs)',
                        color: 'var(--atlas-text-muted-strong)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <Avatar src={skill.author.avatar} name={skill.author.name} size={24} />
                        <span>{skill.author.name}</span>
                        {skill.availability && (
                          <>
                            <span>•</span>
                            <span>{skill.availability}</span>
                          </>
                        )}
                      </div>
                      <span>{formatRelativeTime(skill.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

