import React from 'react';
import PostCard from './PostCard.jsx';

export default function ActivityFeed({
  posts = [],
  loading = false,
  loadingMore = false,
  error,
  actionError = '',
  hasMore = false,
  onRetry,
  onLoadMore,
  onDelete,
  onError,
  currentUserId,
  isAdmin = false,
  emptyTitle = 'No posts yet',
  emptyMessage = 'Campus team requests will appear here.',
}) {
  return (
    <section className="home-activity-feed" aria-label="Campus feed posts">
      {actionError && (
        <p className="home-feed-error" role="alert">
          {actionError}
        </p>
      )}
      {error && posts.length > 0 && (
        <div className="home-feed-error" role="alert">
          <span>Couldn't refresh the feed. Your current posts are still available.</span>
          <button type="button" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}
      {loading ? (
        <div className="home-feed-loading" aria-label="Loading feed" aria-busy="true">
          <span />
          <span />
          <span />
        </div>
      ) : error && posts.length === 0 ? (
        <div className="home-feed-error" role="alert">
          <p>Couldn't load the feed. Please try again.</p>
          <button type="button" onClick={onRetry}>
            Retry
          </button>
        </div>
      ) : posts.length > 0 ? (
        <>
          <ul className="home-post-list">
            {posts.map((post) => (
              <li key={post.id}>
                <PostCard
                  post={post}
                  currentUserId={currentUserId}
                  isAdmin={isAdmin}
                  onDelete={onDelete}
                  onError={onError}
                />
              </li>
            ))}
          </ul>
          {hasMore && (
            <button
              className="home-feed-load-more"
              type="button"
              onClick={onLoadMore}
              disabled={loadingMore}
            >
              {loadingMore ? 'Loading…' : 'Load more'}
            </button>
          )}
        </>
      ) : (
        <div className="home-feed-empty">
          <span className="home-feed-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 5h16v12H8l-4 3z" />
              <path d="M8 9h8M8 13h5" />
            </svg>
          </span>
          <h2>{emptyTitle}</h2>
          <p>{emptyMessage}</p>
        </div>
      )}
    </section>
  );
}
