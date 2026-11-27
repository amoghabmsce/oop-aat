import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchNotifications, markNotificationsAsRead } from '../features/home/api.js';
import { formatRelativeTime } from '../utils/date.js';

function getNotificationIcon(type) {
  if (type?.startsWith('session_reminder')) {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    );
  }
  if (type?.includes('accepted') || type?.includes('confirmed')) {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </svg>
    );
  }
  if (type?.includes('declined') || type?.includes('cancelled')) {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <line x1="15" y1="9" x2="9" y2="15" />
        <line x1="9" y1="9" x2="15" y2="15" />
      </svg>
    );
  }
  if (type?.includes('request')) {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="8.5" cy="7.5" r="4" />
        <line x1="20" y1="8" x2="20" y2="14" />
        <line x1="23" y1="11" x2="17" y2="11" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
    </svg>
  );
}

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Notifications · Campus Connect';
  }, []);

  const loadInitial = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchNotifications({ limit: 20 });
      setItems(res.items || []);
      setNextCursor(res.nextCursor || null);
    } catch (err) {
      setError(err.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const handleLoadMore = async () => {
    if (!nextCursor || loadingMore) return;
    try {
      setLoadingMore(true);
      const res = await fetchNotifications({ limit: 20, cursor: nextCursor });
      setItems((prev) => [...prev, ...(res.items || [])]);
      setNextCursor(res.nextCursor || null);
    } catch (err) {
      setError(err.message || 'Failed to load more notifications');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleItemClick = async (item) => {
    if (!item.isRead) {
      try {
        await markNotificationsAsRead({ ids: [item.id] });
        setItems((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
      } catch {
        // Continue navigation even if marking read fails
      }
    }
    if (item.href) {
      navigate(item.href);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setMarkingAll(true);
      await markNotificationsAsRead({ all: true });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      setError(err.message || 'Failed to mark all as read');
    } finally {
      setMarkingAll(false);
    }
  };

  const hasUnread = items.some((n) => !n.isRead);

  return (
    <div className="home-container" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <header className="home-page-header" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="home-header-titles">
          <span className="home-eyebrow">CAMPUS CONNECT</span>
          <h1 className="text-page-title">Notifications</h1>
        </div>
        {hasUnread && (
          <button
            type="button"
            className="home-refresh-indicator"
            onClick={handleMarkAllRead}
            disabled={markingAll}
            aria-label="Mark all notifications as read"
          >
            <span>{markingAll ? 'Marking...' : 'Mark all as read'}</span>
          </button>
        )}
      </header>

      {loading ? (
        <div className="home-stream" aria-busy="true" aria-label="Loading notifications">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="home-feed-card" style={{ opacity: 0.6, padding: 'var(--space-4)' }}>
              <div className="home-skeleton-line" style={{ width: '60%' }} />
              <div className="home-skeleton-line" style={{ width: '30%', marginTop: 'var(--space-2)' }} />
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
          <h3 className="home-empty-title">We couldn't load notifications</h3>
          <p className="home-empty-desc">{error}</p>
          <button type="button" className="home-load-more-btn" onClick={loadInitial}>
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="home-empty-card">
          <svg viewBox="0 0 24 24" className="home-empty-icon" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
          </svg>
          <h3 className="home-empty-title">No notifications yet</h3>
          <p className="home-empty-desc">When you get updates about sessions, requests or team posts, they'll show up here.</p>
        </div>
      ) : (
        <div className="home-stream" role="feed" aria-label="Notifications list">
          {items.map((item) => (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              className="home-feed-card"
              onClick={() => handleItemClick(item)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleItemClick(item);
                }
              }}
              style={{
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--space-3)',
                padding: 'var(--space-4)',
                backgroundColor: item.isRead ? 'var(--atlas-surface)' : 'var(--atlas-sky-surface)',
                borderLeft: item.isRead ? '1px solid var(--atlas-border)' : '3px solid var(--atlas-primary)',
              }}
              aria-label={`${item.isRead ? 'Read' : 'Unread'}: ${item.text}`}
            >
              <div
                style={{
                  color: item.isRead ? 'var(--atlas-text-muted-strong)' : 'var(--atlas-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  paddingTop: '2px',
                }}
              >
                {getNotificationIcon(item.type)}
              </div>
              <div style={{ flex: 1 }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: item.isRead ? 'normal' : '600',
                    color: 'var(--atlas-text)',
                    lineHeight: 'var(--line-height-small)',
                  }}
                >
                  {item.text}
                </p>
                <span
                  style={{
                    display: 'block',
                    marginTop: 'var(--space-1)',
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--atlas-text-muted-strong)',
                  }}
                >
                  {formatRelativeTime(item.createdAt)}
                </span>
              </div>
              {!item.isRead && (
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--atlas-primary)',
                    marginTop: '6px',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                />
              )}
            </div>
          ))}

          {nextCursor && (
            <button
              type="button"
              className="home-load-more-btn"
              onClick={handleLoadMore}
              disabled={loadingMore}
            >
              {loadingMore ? 'Loading...' : 'Load more'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

