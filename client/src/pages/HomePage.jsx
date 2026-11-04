import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { NavigationIcon } from '../constants/navigation.js';
import ActivityFeed from '../components/ActivityFeed.jsx';
import FeedFilter from '../components/FeedFilter.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useFeed } from '../hooks/useFeed.js';

export default function HomePage() {
  const {
    onOpenPostRequirement,
    feedRevision = 0,
    isAuthenticated = false,
  } = useOutletContext();
  const { user, loading: authLoading } = useAuth();
  const [filter, setFilter] = useState('all');
  const [actionError, setActionError] = useState('');
  const {
    items,
    loading,
    loadingMore,
    error,
    nextCursor,
    loadMore,
    refresh,
    deletePost,
  } = useFeed(filter === 'all' ? undefined : filter, isAuthenticated);

  useEffect(() => {
    document.title = 'Home · Campus Connect';
  }, []);

  useEffect(() => {
    if (feedRevision > 0) refresh();
  }, [feedRevision, refresh]);

  const emptyLabel =
    filter === 'team_request'
      ? 'No team requests yet'
      : filter === 'skill_share'
        ? 'No skill shares yet'
        : 'No campus posts yet';

  return (
    <div className="home-page">
      <header className="home-feed-header">
        <div>
          <span className="eyebrow">Campus Connect</span>
          <h1>Home</h1>
          <p>Find campus teams and share what you're working on.</p>
        </div>
        {isAuthenticated ? (
          <button
            type="button"
            className="home-create-post"
            aria-label="Post requirement"
            onClick={onOpenPostRequirement}
          >
            <NavigationIcon name="plus" size={18} />
            <span>Post requirement</span>
          </button>
        ) : (
          <Link className="home-create-post" to="/login" aria-label="Sign in to post">
            <NavigationIcon name="plus" size={18} />
            <span>Sign in to post</span>
          </Link>
        )}
      </header>

      <section className="home-feed" aria-labelledby="home-feed-title">
        <div className="home-feed-section-header">
          <div>
            <h2 id="home-feed-title">Campus feed</h2>
            <p>Team requests from your campus community</p>
          </div>
          <FeedFilter value={filter} onChange={setFilter} />
        </div>
        <ActivityFeed
          posts={items}
          loading={authLoading || loading}
          loadingMore={loadingMore}
          error={error}
          actionError={actionError}
          hasMore={Boolean(nextCursor)}
          onRetry={refresh}
          onLoadMore={loadMore}
          onDelete={deletePost}
          onError={(deleteError) =>
            setActionError(
              deleteError?.message || 'Unable to delete this post. Please try again.'
            )
          }
          currentUserId={user?.id || user?._id}
          isAdmin={user?.role === 'admin'}
          emptyTitle={emptyLabel}
          emptyMessage={
            isAuthenticated
              ? 'There are no feed posts available yet. You can post a team requirement to get started.'
              : 'Sign in with your campus account to view and post in the campus feed.'
          }
        />
      </section>
    </div>
  );
}
