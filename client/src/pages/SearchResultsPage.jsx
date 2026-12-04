import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../components/Avatar.jsx';
import { useSearch } from '../hooks/useSearch.js';
import { profilePath } from '../utils/profilePath.js';
import '../styles/search.css';

function HighlightText({ text, query }) {
  const str = String(text || '');
  const q = String(query || '').trim().replace(/^@+/, '');
  if (!q || q.length < 2) return str;
  const lower = str.toLowerCase();
  const qLower = q.toLowerCase();
  const idx = lower.indexOf(qLower);
  if (idx === -1) return str;
  return (
    <>
      {str.slice(0, idx)}
      <mark className="search-highlight">{str.slice(idx, idx + q.length)}</mark>
      {str.slice(idx + q.length)}
    </>
  );
}

export default function SearchResultsPage() {
  const {
    inputQuery,
    setInputQuery,
    query,
    type,
    kind,
    openOnly,
    updateFilter,
    people,
    posts,
    hasMorePeople,
    hasMorePosts,
    nextCursor,
    loading,
    loadingMore,
    error,
    retry,
    loadMore,
    suggestions,
    suggestionsLoading,
    recentSearches,
    clearRecentSearches,
  } = useSearch();

  useEffect(() => {
    document.title = query ? `Search: "${query}" · Campus Connect` : 'Search · Campus Connect';
  }, [query]);

  const showPeople = (type === 'all' || type === 'people') && people.length > 0;
  const showPosts = (type === 'all' || type === 'posts') && posts.length > 0;
  const hasAny = showPeople || showPosts;

  return (
    <div className="search-page">
      <header className="search-header">
        <h1 className="text-page-title search-title">Search</h1>

        <form
          className="search-bar-form"
          role="search"
          onSubmit={(e) => e.preventDefault()}
        >
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <label htmlFor="search-page-input" className="sr-only">
            Search people, skills, or team posts
          </label>
          <input
            id="search-page-input"
            type="search"
            className="search-bar-input"
            placeholder="Search by Campus Connect ID, name, skill, or team title"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            maxLength={50}
          />
          {inputQuery && (
            <button
              type="button"
              className="search-bar-clear"
              aria-label="Clear search"
              onClick={() => setInputQuery('')}
            >
              ✕
            </button>
          )}
        </form>

        <div className="search-controls">
          <div className="search-tabs" role="tablist" aria-label="Result type">
            {[
              { id: 'all', label: 'All' },
              { id: 'people', label: 'People' },
              { id: 'posts', label: 'Posts' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={type === tab.id}
                className={`search-tab${type === tab.id ? ' is-active' : ''}`}
                onClick={() => updateFilter({ type: tab.id })}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {type !== 'people' && (
            <div className="search-chips">
              {[
                { id: 'all', label: 'All posts' },
                { id: 'skills', label: 'Skill Share' },
                { id: 'teams', label: 'Teams' },
              ].map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={kind === chip.id}
                  className={`search-chip${kind === chip.id ? ' is-active' : ''}`}
                  onClick={() => updateFilter({ kind: chip.id })}
                >
                  {chip.label}
                </button>
              ))}

              <label className="search-open-toggle">
                <input
                  type="checkbox"
                  checked={openOnly}
                  onChange={(e) => updateFilter({ openOnly: e.target.checked })}
                />
                <span>Open only</span>
              </label>
            </div>
          )}
        </div>
      </header>

      {!inputQuery.trim() ? (
        <div className="search-discover">
          {recentSearches.length > 0 && (
            <section className="search-section" aria-labelledby="search-recent-heading">
              <div className="search-section-head">
                <h2 id="search-recent-heading" className="search-section-title">
                  Recent searches
                </h2>
                <button
                  type="button"
                  className="search-btn"
                  onClick={clearRecentSearches}
                >
                  Clear
                </button>
              </div>
              <div className="search-chips">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="search-chip"
                    onClick={() => setInputQuery(term)}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </section>
          )}

          {suggestionsLoading ? (
            <div className="search-grid" aria-busy="true" aria-label="Loading recommendations">
              {[1, 2, 3].map((n) => (
                <div key={n} className="search-post-card" style={{ minHeight: '110px', opacity: 0.6 }} />
              ))}
            </div>
          ) : (
            <>
              {suggestions.people.length > 0 && (
                <section className="search-section" aria-labelledby="search-rec-people-heading">
                  <div className="search-section-head">
                    <h2 id="search-rec-people-heading" className="search-section-title">
                      People you may know
                    </h2>
                  </div>
                  <div className="search-grid">
                    {suggestions.people.map((person) => (
                      <Link
                        key={person.id}
                        to={profilePath(person)}
                        className="search-person-card"
                      >
                        <div className="search-person-row">
                          <Avatar src={person.avatar} name={person.name} alt={person.name} />
                          <div className="search-person-meta">
                            <span className="search-person-name">{person.name}</span>
                            {person.username && (
                              <span className="search-person-handle">@{person.username}</span>
                            )}
                            <span className="search-person-sub">
                              {[person.department, person.year ? `${person.year} year` : '']
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          </div>
                        </div>
                        {person.reason && (
                          <span className="search-tag">{person.reason}</span>
                        )}
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {suggestions.skills.length > 0 && (
                <section className="search-section" aria-labelledby="search-rec-skills-heading">
                  <div className="search-section-head">
                    <h2 id="search-rec-skills-heading" className="search-section-title">
                      Open skill shares
                    </h2>
                  </div>
                  <div className="search-grid">
                    {suggestions.skills.map((post) => (
                      <Link
                        key={post.id}
                        to={`/skills/${post.id}`}
                        className="search-post-card"
                      >
                        <div className="search-section-head">
                          <span className="search-tag">
                            {post.type === 'teach' ? 'Teaching' : 'Learning'}
                          </span>
                          <span className="search-tag">Open</span>
                        </div>
                        <p className="search-post-title">{post.title}</p>
                        {post.category && (
                          <p className="search-post-desc">{post.category}</p>
                        )}
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {suggestions.teams.length > 0 && (
                <section className="search-section" aria-labelledby="search-rec-teams-heading">
                  <div className="search-section-head">
                    <h2 id="search-rec-teams-heading" className="search-section-title">
                      Open teams
                    </h2>
                  </div>
                  <div className="search-grid">
                    {suggestions.teams.map((team) => (
                      <Link
                        key={team.id}
                        to={`/find-teammates/${team.id}`}
                        className="search-post-card"
                      >
                        <div className="search-section-head">
                          <span className="search-tag">Team</span>
                          <span className="search-tag">
                            {team.memberCount} of {team.teamSize} members
                          </span>
                        </div>
                        <p className="search-post-title">{team.title}</p>
                        {team.eventName && (
                          <p className="search-post-desc">{team.eventName}</p>
                        )}
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {suggestions.people.length === 0 &&
                suggestions.skills.length === 0 &&
                suggestions.teams.length === 0 && (
                  <div className="search-state-card">
                    <p className="search-section-title">Search Campus Connect</p>
                    <p className="search-post-desc">
                      Find classmates by Campus Connect ID or name, or discover Skill Share and Team posts.
                    </p>
                  </div>
                )}
            </>
          )}
        </div>
      ) : query.length < 2 ? (
        <div className="search-state-card">
          <p className="search-section-title">Type at least 2 characters</p>
          <p className="search-post-desc">
            Keep typing to search people, Skill Share posts, and teams.
          </p>
        </div>
      ) : loading ? (
        <div className="search-grid" aria-busy="true" aria-label="Loading search results">
          {[1, 2, 3].map((n) => (
            <div key={n} className="search-post-card" style={{ minHeight: '110px', opacity: 0.6 }} />
          ))}
        </div>
      ) : error ? (
        <div className="search-state-card" role="alert">
          <p className="search-section-title">Unable to load search results</p>
          <p className="search-post-desc">{error.message || 'Please try again.'}</p>
          <button type="button" className="search-btn search-btn--primary" onClick={retry}>
            Retry
          </button>
        </div>
      ) : !hasAny ? (
        <div className="search-state-card">
          <p className="search-section-title">No results found</p>
          <p className="search-post-desc">
            Try a different Campus Connect ID, name, or post title.
          </p>
        </div>
      ) : (
        <>
          {showPeople && (
            <section className="search-section" aria-labelledby="search-people-heading">
              <div className="search-section-head">
                <h2 id="search-people-heading" className="search-section-title">
                  People
                </h2>
                {type === 'all' && hasMorePeople && (
                  <button
                    type="button"
                    className="search-btn"
                    onClick={() => updateFilter({ type: 'people' })}
                  >
                    See all people
                  </button>
                )}
              </div>

              <div className="search-grid">
                {people.map((person) => (
                  <Link
                    key={person.id}
                    to={profilePath(person)}
                    className="search-person-card"
                  >
                    <div className="search-person-row">
                      <Avatar src={person.avatar} name={person.name} alt={person.name} />
                      <div className="search-person-meta">
                        <span className="search-person-name">
                          <HighlightText text={person.name} query={query} />
                        </span>
                        {person.username && (
                          <span className="search-person-handle">
                            @<HighlightText text={person.username} query={query} />
                          </span>
                        )}
                        <span className="search-person-sub">
                          {[person.department, person.year ? `${person.year} year` : '']
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </div>
                    </div>
                    {person.headline && (
                      <p className="search-post-desc">{person.headline}</p>
                    )}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {showPosts && (
            <section className="search-section" aria-labelledby="search-posts-heading">
              <div className="search-section-head">
                <h2 id="search-posts-heading" className="search-section-title">
                  Posts
                </h2>
                {type === 'all' && hasMorePosts && (
                  <button
                    type="button"
                    className="search-btn"
                    onClick={() => updateFilter({ type: 'posts' })}
                  >
                    See all posts
                  </button>
                )}
              </div>

              <div className="search-grid">
                {posts.map((post) => (
                  <Link
                    key={`${post.kind}-${post.id}`}
                    to={post.kind === 'skill' ? `/skills/${post.id}` : `/find-teammates/${post.id}`}
                    className="search-post-card"
                  >
                    <div className="search-section-head">
                      <span className="search-tag">
                        {post.kind === 'skill'
                          ? post.type === 'teach'
                            ? 'Teaching'
                            : 'Learning'
                          : 'Team'}
                      </span>
                      <span className="search-tag">{post.status}</span>
                    </div>
                    <h3 className="search-post-title">
                      <HighlightText text={post.title} query={query} />
                    </h3>
                    {post.kind === 'team' ? (
                      <p className="search-post-meta">
                        <HighlightText text={post.event_name} query={query} /> ·{' '}
                        {post.spotsLeft} {post.spotsLeft === 1 ? 'spot' : 'spots'} left
                      </p>
                    ) : (
                      post.description && (
                        <p className="search-post-desc">{post.description}</p>
                      )
                    )}
                    <div className="search-tags">
                      {(post.kind === 'skill' ? post.tags : post.skills)?.map((tag) => (
                        <span key={tag} className="search-tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {nextCursor && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                type="button"
                className="search-btn"
                onClick={loadMore}
                disabled={loadingMore}
              >
                {loadingMore ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
