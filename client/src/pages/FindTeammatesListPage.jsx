import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import TeamCard from '../features/teammates/components/TeamCard.jsx';
import TeamViewChips from '../features/teammates/components/TeamViewChips.jsx';
import Toast from '../components/Toast.jsx';
import { useTeamPosts } from '../features/teammates/api.js';
import '../styles/teammates.css';

export default function FindTeammatesListPage() {
  const [view, setView] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    document.title = 'Find Teammates | Campus Connect';
  }, []);

  const {
    posts,
    nextCursor,
    myTeamCount,
    loading,
    loadingMore,
    error,
    toastMessage,
    setToastMessage,
    joiningPostId,
    loadMore,
    handleJoin,
    refetch,
  } = useTeamPosts({ q: searchQuery, view });

  return (
    <section className="team-list-container" aria-labelledby="teammates-page-title">
      {/* 1. Page Header (Page title with primary button) */}
      <header className="team-page-header">
        <h1 id="teammates-page-title" className="text-page-title">
          Find Teammates
        </h1>
        <Link to="/find-teammates/new" className="team-btn-primary team-footer-btn">
          Post requirement
        </Link>
      </header>

      {/* 2 & 3. Controls: SearchBar and Radio Chips */}
      <div className="team-controls-row">
        <div className="team-search-bar">
          <svg
            className="team-search-icon"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by event, project or skill"
            aria-label="Search by event, project or skill"
            className="team-search-input"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="team-search-clear"
              aria-label="Clear search"
            >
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
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        <TeamViewChips value={view} onChange={(newView) => setView(newView)} />
      </div>

      {/* 4. List Content or States */}
      {loading ? (
        <div className="team-cards-list" aria-busy="true" aria-label="Loading posts">
          <div className="skeleton-card" style={{ height: '180px' }} />
          <div className="skeleton-card" style={{ height: '180px' }} />
          <div className="skeleton-card" style={{ height: '180px' }} />
        </div>
      ) : error ? (
        <div className="team-error-state" role="alert">
          <h3>Failed to load requests</h3>
          <p>{error}</p>
          <button
            type="button"
            className="team-btn-primary team-footer-btn"
            onClick={refetch}
          >
            Retry
          </button>
        </div>
      ) : posts.length === 0 ? (
        searchQuery ? (
          <div className="team-empty-state">
            <h3>No team requests match your search.</h3>
            <button
              type="button"
              className="team-btn-secondary team-footer-btn"
              onClick={() => setSearchQuery('')}
            >
              Clear search
            </button>
          </div>
        ) : view === 'mine' ? (
          <div className="team-empty-state">
            <h3>You haven't posted a team request.</h3>
            <Link to="/find-teammates/new" className="team-btn-primary team-footer-btn">
              Post requirement
            </Link>
          </div>
        ) : view === 'joined' ? (
          <div className="team-empty-state">
            <h3>You haven't joined a team yet.</h3>
            <button
              type="button"
              className="team-btn-primary team-footer-btn"
              onClick={() => setView('all')}
            >
              Browse requests
            </button>
          </div>
        ) : (
          <div className="team-empty-state">
            <h3>No team requests yet. Post the first one.</h3>
            <Link to="/find-teammates/new" className="team-btn-primary team-footer-btn">
              Post requirement
            </Link>
          </div>
        )
      ) : (
        <div className="team-cards-list">
          {posts.map((post) => (
            <TeamCard
              key={post.id}
              post={post}
              myTeamCount={myTeamCount}
              joining={joiningPostId === post.id}
              onJoin={handleJoin}
            />
          ))}

          {nextCursor && (
            <div className="team-load-more-row">
              <button
                type="button"
                className="team-btn-secondary team-footer-btn"
                disabled={loadingMore}
                onClick={loadMore}
              >
                {loadingMore ? 'Loading...' : 'Load more'}
              </button>
            </div>
          )}
        </div>
      )}

      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
    </section>
  );
}
