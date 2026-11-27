import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import TeamCard from '../features/teammates/components/TeamCard.jsx';
import TeamViewChips from '../features/teammates/components/TeamViewChips.jsx';
import PostRequirementModal from '../features/teammates/components/PostRequirementModal.jsx';
import Toast from '../components/Toast.jsx';
import { useTeamPosts } from '../features/teammates/api.js';
import '../styles/teammates.css';

export default function FindTeammatesListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialView = searchParams.get('view') || 'all';
  const [view, setView] = useState(initialView);
  const [searchQuery, setSearchQuery] = useState('');
  const [bannerVisible, setBannerVisible] = useState(true);
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [editingDraft, setEditingDraft] = useState(null);

  useEffect(() => {
    const v = searchParams.get('view') || 'all';
    setView(v);
  }, [searchParams]);

  const handleViewChange = (newView) => {
    setView(newView);
    if (newView === 'all') {
      searchParams.delete('view');
    } else {
      searchParams.set('view', newView);
    }
    setSearchParams(searchParams);
  };

  useEffect(() => {
    document.title = 'Find Teammates | Campus Connect';
  }, []);

  const {
    posts,
    nextCursor,
    stats,
    loading,
    loadingMore,
    error,
    toastMessage,
    setToastMessage,
    loadMore,
    refetch,
  } = useTeamPosts({ q: searchQuery, view });

  const activeCount = stats?.activeOpportunities ?? posts.length;
  const hostedCount = stats?.hostedCount ?? 0;
  const openTeamsCount = stats?.openTeamsCount ?? posts.filter(p => !p.is_closed && !p.is_full).length;

  return (
    <section className="team-list-container" aria-labelledby="teammates-page-title">
      {/* 1. Announcement Banner */}
      {bannerVisible && (
        <div className="team-announcement-banner">
          <div className="team-banner-left">
            <svg
              className="team-banner-icon"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <span className="team-banner-text">
              Campus Connect updates will appear here. Hackathon team registrations close in 4 days.
            </span>
          </div>
          <button
            type="button"
            className="team-banner-close-btn"
            onClick={() => setBannerVisible(false)}
            aria-label="Dismiss banner"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      )}

      {/* 2. Hero Header Row */}
      <header className="team-page-hero-header">
        <div className="team-hero-titles">
          <h1 id="teammates-page-title" className="text-page-title">
            Find Teammates
          </h1>
          <p className="team-hero-subtitle">
            Discover interdisciplinary collaborators for research, hackathons, and campus capstones.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingDraft(null);
            setIsPostModalOpen(true);
          }}
          className="team-btn-primary team-post-req-btn"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          <span>Post requirement</span>
        </button>
      </header>

      {/* 3. Search and Discovery Bar */}
      <div className="team-search-bar">
        <svg
          className="team-search-icon"
          width="20"
          height="20"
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

      {/* 4. Quick Stats & Filter Bar Strip */}
      <div className="team-stats-strip">
        <TeamViewChips value={view} onChange={handleViewChange} />

        <div className="team-stats-counters" aria-label="Team listings summary statistics">
          <span className="team-stat-item">
            <span className="team-stat-dot team-stat-dot-primary" aria-hidden="true"></span>
            <strong>{activeCount}</strong> Active Opportunities
          </span>
          <span className="team-stat-divider" aria-hidden="true">•</span>
          <span className="team-stat-item">
            <span className="team-stat-dot team-stat-dot-secondary" aria-hidden="true"></span>
            <strong>{hostedCount}</strong> Hosted
          </span>
          <span className="team-stat-divider" aria-hidden="true">•</span>
          <span className="team-stat-item">
            <span className="team-stat-dot team-stat-dot-teal" aria-hidden="true"></span>
            <strong>{openTeamsCount}</strong> Open Teams
          </span>
        </div>
      </div>

      {/* 5. Listing Header Eyebrow */}
      <div className="team-feed-eyebrow-row">
        <span className="team-feed-eyebrow">
          {view === 'drafts' ? 'Your Saved Drafts' : 'Team Listings'}
        </span>
        <span className="team-feed-hint">
          {view === 'drafts' ? 'Click any draft to continue editing' : 'Click any post to view full details'}
        </span>
      </div>

      {/* 6. Cards Grid or States */}
      {loading ? (
        <div className="team-cards-grid" aria-busy="true" aria-label="Loading posts">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="team-skeleton-card" />
          ))}
        </div>
      ) : error ? (
        <div className="team-empty-state" role="alert">
          <svg
            className="team-empty-icon"
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <h3 className="team-empty-title">Failed to load posts</h3>
          <p className="team-empty-subtitle">{error}</p>
          <button
            type="button"
            className="team-btn-primary"
            onClick={refetch}
          >
            Retry
          </button>
        </div>
      ) : posts.length === 0 ? (
        <div className="team-empty-state" role="status">
          <svg
            className="team-empty-icon"
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
            <line x1="8" y1="11" x2="14" y2="11" />
          </svg>
          <h3 className="team-empty-title">
            {view === 'drafts' ? 'No saved drafts' : 'No matching teams found'}
          </h3>
          <p className="team-empty-subtitle">
            {view === 'drafts'
              ? 'Requirements you save as drafts will be kept here until you are ready to publish them.'
              : 'Try adjusting your search terms, removing filters, or create a brand new team requirement.'}
          </p>
        </div>
      ) : (
        <>
          <div className="team-cards-grid">
            {posts.map((post) => (
              <TeamCard
                key={post.id}
                post={post}
                onDraftClick={(draft) => {
                  setEditingDraft(draft);
                  setIsPostModalOpen(true);
                }}
              />
            ))}
          </div>

          {nextCursor && (
            <div className="team-load-more-row">
              <button
                type="button"
                className="team-btn-secondary"
                onClick={loadMore}
                disabled={loadingMore}
              >
                {loadingMore ? 'Loading...' : 'Load more posts'}
              </button>
            </div>
          )}
        </>
      )}

      {/* Post Requirement Inline Modal */}
      <PostRequirementModal
        isOpen={isPostModalOpen}
        initialData={editingDraft || {}}
        onClose={() => {
          setIsPostModalOpen(false);
          setEditingDraft(null);
        }}
        onSuccess={() => {
          setToastMessage('Team requirement published successfully!');
          refetch();
        }}
      />

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </section>
  );
}
