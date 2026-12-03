import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import HomeFeedCard from '../components/HomeFeedCard.jsx';
import HomeUpcomingSessions from '../components/HomeUpcomingSessions.jsx';
import CampusMatches from '../components/CampusMatches.jsx';
import NoticeStrip from '../components/NoticeStrip.jsx';
import Toast from '../components/Toast.jsx';
import RequestModal from '../features/skillshare/components/RequestModal.jsx';
import CopilotForYouStrip from '../components/copilot/CopilotForYouStrip.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useHomeFeed } from '../features/home/useHomeFeed.js';
import { useCopilotSuggestions } from '../hooks/useCopilotSuggestions.js';
import { DEPARTMENTS } from '../../../shared/constants/departments.js';
import { deleteTeammatePost } from '../features/teammates/api.js';
import { deleteSkillPost } from '../features/skillshare/api.js';

export default function HomePage() {
  const { user, loading: authLoading } = useAuth();
  const outletContext = useOutletContext() || {};
  const {
    notice,
    newPostsCount: statusNewPostsCount,
    setHomeStatusParams,
    refetchStatus,
  } = outletContext;

  const [selectedSkillPost, setSelectedSkillPost] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const {
    items,
    nextCursor,
    asOf,
    viewer,
    loading,
    loadingMore,
    error,
    filters,
    isCopilotFiltered,
    setFilters,
    resetFilters,
    loadMore,
    refresh,
    updateItem,
    removeItem,
  } = useHomeFeed();

  const copilotSuggestions = useCopilotSuggestions({ enabled: Boolean(user) });

  const effectiveNewPostsCount = statusNewPostsCount || 0;

  useEffect(() => {
    document.title = 'Home · Campus Connect';
  }, []);

  useEffect(() => {
    if (setHomeStatusParams) {
      setHomeStatusParams({
        since: asOf,
        type: filters.type,
        department: filters.department,
        openOnly: filters.openOnly,
        endingSoon: filters.endingSoon,
      });
    }
    return () => {
      if (setHomeStatusParams) {
        setHomeStatusParams({ since: null });
      }
    };
  }, [
    asOf,
    filters.type,
    filters.department,
    filters.openOnly,
    filters.endingSoon,
    setHomeStatusParams,
  ]);

  const handleRefresh = async () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const res = await refresh();
    if (refetchStatus) {
      refetchStatus();
    }
    if (!res.success && items.length > 0) {
      setToastMessage("Couldn't refresh feed. Please check your connection.");
    }
  };

  const handleDeletePost = async (post) => {
    try {
      if (post.kind === 'team_request' || post.type === 'team_request') {
        await deleteTeammatePost(post.id);
      } else {
        await deleteSkillPost(post.id);
      }
      removeItem(post.id);
      setToastMessage('Post deleted');
    } catch (err) {
      setToastMessage(err.message || 'Could not delete post');
    }
  };

  const handleConnectSuccess = () => {
    if (selectedSkillPost) {
      updateItem(selectedSkillPost.id, { viewerState: 'pending' });
    }
    setSelectedSkillPost(null);
    setToastMessage('Request sent to connect');
  };

  const isFiltersActive =
    filters.type !== 'all' ||
    Boolean(filters.department) ||
    !filters.openOnly ||
    filters.endingSoon ||
    filters.sort !== 'recommended';

  return (
    <div className="home-container">
      {/* Dynamic Announcement / Status Notice Strip */}
      <NoticeStrip notice={notice} />

      {/* Editorial Page Header */}
      <header className="home-page-header">
        <div className="home-header-titles">
          <span className="home-eyebrow">CAMPUS CONNECT</span>
          <h1 className="text-page-title">Home</h1>
        </div>
        <div className="home-header-actions">
          <button
            type="button"
            className="home-refresh-indicator"
            onClick={handleRefresh}
            aria-label="Refresh campus feed"
          >
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.19" />
            </svg>
            <span>Refresh feed</span>
          </button>
        </div>
      </header>

      {/* Feed Category Chips */}
      <section className="home-feed-controls" aria-label="Feed category tabs">
        <div className="home-filter-chips" role="tablist" aria-label="Feed category">
          <button
            type="button"
            role="tab"
            aria-selected={filters.type === 'all'}
            className={`home-chip-btn ${filters.type === 'all' ? 'is-active' : ''}`}
            onClick={() => setFilters({ type: 'all' })}
          >
            All
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filters.type === 'team_request'}
            className={`home-chip-btn ${filters.type === 'team_request' ? 'is-active' : ''}`}
            onClick={() => setFilters({ type: 'team_request' })}
          >
            Team requests
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filters.type === 'skill_share'}
            className={`home-chip-btn ${filters.type === 'skill_share' ? 'is-active' : ''}`}
            onClick={() => setFilters({ type: 'skill_share' })}
          >
            Skill share
          </button>
        </div>

        {/* Mobile secondary filter toolbar (visible on <1024px) */}
        <div className="home-mobile-filter-row">
          <button
            type="button"
            className={`home-mobile-filter-btn ${isFiltersActive ? 'is-active' : ''}`}
            onClick={() => setMobileFilterOpen((open) => !open)}
            aria-expanded={mobileFilterOpen}
            aria-label="Filter posts by department and status"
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
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            <span>
              {filters.department ? `Dept: ${filters.department}` : 'All Departments'}
              {filters.endingSoon ? ' · Ending Soon' : ''}
            </span>
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              style={{
                transform: mobileFilterOpen ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.15s',
              }}
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>

        {mobileFilterOpen && (
          <div
            className="home-mobile-filter-panel"
            role="region"
            aria-label="Mobile feed filters"
          >
            <div className="home-mobile-filter-scroll">
              <button
                type="button"
                className={`home-rail-pill ${!filters.department ? 'is-active' : ''}`}
                onClick={() => setFilters({ department: '' })}
              >
                All
              </button>
              {DEPARTMENTS.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  className={`home-rail-pill ${filters.department === dept ? 'is-active' : ''}`}
                  onClick={() => setFilters({ department: dept })}
                >
                  {dept}
                </button>
              ))}
            </div>
            <div className="home-mobile-filter-checkboxes">
              <label className="home-checkbox-label">
                <input
                  type="checkbox"
                  checked={filters.openOnly}
                  onChange={(e) => setFilters({ openOnly: e.target.checked })}
                />
                <span>Open posts only</span>
              </label>
              <label className="home-checkbox-label">
                <input
                  type="checkbox"
                  checked={filters.endingSoon}
                  onChange={(e) => setFilters({ endingSoon: e.target.checked })}
                />
                <span>Ending soon</span>
              </label>
            </div>
          </div>
        )}

        {/* New Posts Pill Indicator */}
        {effectiveNewPostsCount > 0 && (
          <div className="home-new-posts-row">
            <button
              type="button"
              className="home-refresh-indicator"
              onClick={handleRefresh}
              aria-label={`${effectiveNewPostsCount} new posts available, click to refresh`}
            >
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                aria-hidden="true"
              >
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
              <span>
                {effectiveNewPostsCount} new{' '}
                {effectiveNewPostsCount === 1 ? 'post' : 'posts'}
              </span>
            </button>
          </div>
        )}
      </section>

      {/* "For you" Personalized Strip */}
      <CopilotForYouStrip
        items={copilotSuggestions.items}
        loading={copilotSuggestions.loading}
        refreshing={copilotSuggestions.refreshing}
        error={copilotSuggestions.error}
        rateLimited={copilotSuggestions.rateLimited}
        onRefresh={copilotSuggestions.refresh}
        onRetry={copilotSuggestions.retry}
        onDismiss={copilotSuggestions.dismiss}
      />

      {/* Copilot "Show on home" Filter Banner */}
      {isCopilotFiltered && (
        <div className="copilot-home-filter-banner" role="status">
          <span className="text-small">
            Filtered by Campus Copilot
            {filters.type !== 'all'
              ? ` · ${filters.type === 'team_request' ? 'Team requests' : 'Skill share'}`
              : ''}
            {filters.department ? ` · ${filters.department}` : ''}
          </span>
          <button
            type="button"
            className="copilot-home-filter-clear text-small"
            onClick={resetFilters}
          >
            Clear filter
          </button>
        </div>
      )}

      {/* 12-Column Grid */}
      <div className="home-grid">
        {/* Left Feed Stream (8 Columns) */}
        <main className="home-stream" aria-label="Main campus feed stream">
          {loading || authLoading ? (
            <div className="home-stream" aria-busy="true" aria-label="Loading posts">
              {[1, 2, 3].map((n) => (
                <div key={n} className="home-feed-card" style={{ opacity: 0.7 }}>
                  <div className="home-mini-session-skeleton">
                    <div className="home-skeleton-line" style={{ width: '40%' }} />
                    <div className="home-skeleton-line" style={{ width: '80%' }} />
                    <div className="home-skeleton-line" style={{ width: '60%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="home-empty-card" role="alert">
              <svg
                viewBox="0 0 24 24"
                className="home-empty-icon"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <h3 className="home-empty-title">We couldn't load the feed</h3>
              <p className="home-empty-desc">
                We couldn't load the feed. Please try again.
              </p>
              <button
                type="button"
                className="home-load-more-btn"
                onClick={handleRefresh}
              >
                Retry
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="home-empty-card">
              <svg
                viewBox="0 0 24 24"
                className="home-empty-icon"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <rect x="2" y="3" width="20" height="14" rx="2" />
                <line x1="8" y1="21" x2="16" y2="21" />
                <line x1="12" y1="17" x2="12" y2="21" />
              </svg>
              <h3 className="home-empty-title">
                {isFiltersActive ? 'No matching posts' : 'No posts yet'}
              </h3>
              <p className="home-empty-desc">
                {isFiltersActive
                  ? 'No posts match your filters.'
                  : 'No posts yet. Post a team requirement or share a skill.'}
              </p>
              {isFiltersActive ? (
                <button
                  type="button"
                  className="home-load-more-btn"
                  onClick={resetFilters}
                >
                  Reset filters
                </button>
              ) : (
                <Link to="/find-teammates" className="home-load-more-btn">
                  Find Teammates
                </Link>
              )}
            </div>
          ) : (
            <>
              {items.map((post) => (
                <HomeFeedCard
                  key={post.id}
                  post={post}
                  viewer={viewer}
                  currentUser={user}
                  onRequestConnect={(skillPost) => setSelectedSkillPost(skillPost)}
                  onUpdatePost={updateItem}
                  onDeletePost={handleDeletePost}
                  onToast={(msg) => setToastMessage(msg)}
                />
              ))}

              {nextCursor && (
                <button
                  type="button"
                  className="home-load-more-btn"
                  onClick={loadMore}
                  disabled={loadingMore}
                  aria-label="Load more posts"
                >
                  {loadingMore ? 'Loading more...' : 'Load more posts'}
                </button>
              )}
            </>
          )}
        </main>

        {/* Right Sidebar Rail (4 Columns, >=1280px) */}
        <aside className="home-rail" aria-label="Sidebar filters and widgets">
          {/* 1. Filter Feed Card */}
          <section className="home-rail-card" aria-labelledby="rail-filter-heading">
            <div className="home-rail-header">
              <h3 id="rail-filter-heading" className="home-rail-title">
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <circle cx="6" cy="8" r="3" />
                  <circle cx="18" cy="16" r="3" />
                  <path d="M9 8h12M3 16h12" />
                </svg>
                <span>Filter Feed</span>
              </h3>
              <button
                type="button"
                className="home-rail-reset-btn"
                onClick={resetFilters}
                aria-label="Reset all feed filters"
              >
                Reset
              </button>
            </div>

            {/* Department */}
            <div className="home-filter-group">
              <label className="home-filter-label">Department</label>
              <div className="home-filter-pills">
                <button
                  type="button"
                  className={`home-rail-pill ${!filters.department ? 'is-active' : ''}`}
                  onClick={() => setFilters({ department: '' })}
                >
                  All
                </button>
                {DEPARTMENTS.map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    className={`home-rail-pill ${filters.department === dept ? 'is-active' : ''}`}
                    onClick={() => setFilters({ department: dept })}
                  >
                    {dept}
                  </button>
                ))}
              </div>
            </div>

            {/* Status Checkboxes */}
            <div className="home-filter-group">
              <label className="home-filter-label">Status</label>
              <label className="home-checkbox-label">
                <input
                  type="checkbox"
                  checked={filters.openOnly}
                  onChange={(e) => setFilters({ openOnly: e.target.checked })}
                />
                <span>Open posts only</span>
              </label>
              <label className="home-checkbox-label">
                <input
                  type="checkbox"
                  checked={filters.endingSoon}
                  onChange={(e) => setFilters({ endingSoon: e.target.checked })}
                />
                <span>Ending soon</span>
              </label>
            </div>

            {/* Sort Options: Recommended | Latest */}
            <div className="home-filter-group">
              <label className="home-filter-label">Sort</label>
              <div
                className="home-filter-pills"
                role="radiogroup"
                aria-label="Sort order"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={filters.sort === 'recommended'}
                  className={`home-rail-pill ${filters.sort === 'recommended' ? 'is-active' : ''}`}
                  onClick={() => setFilters({ sort: 'recommended' })}
                >
                  Recommended
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={filters.sort === 'latest'}
                  className={`home-rail-pill ${filters.sort === 'latest' ? 'is-active' : ''}`}
                  onClick={() => setFilters({ sort: 'latest' })}
                >
                  Latest
                </button>
              </div>
            </div>
          </section>

          {/* 2. Your Upcoming Sessions */}
          <HomeUpcomingSessions currentUserId={user?.id || user?._id} />

          {/* 3. People You May Connect With */}
          <CampusMatches />
        </aside>
      </div>

      {/* Connect Request Modal */}
      {selectedSkillPost && (
        <RequestModal
          open={Boolean(selectedSkillPost)}
          post={selectedSkillPost}
          onClose={() => setSelectedSkillPost(null)}
          onSuccess={handleConnectSuccess}
        />
      )}

      {/* Toast Feedback */}
      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
    </div>
  );
}
