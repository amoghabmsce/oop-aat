import React, { useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useNotifications } from '../hooks/useNotifications.js';
import NotificationItem from '../components/notifications/NotificationItem.jsx';
import '../components/notifications/notifications.css';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'important', label: 'Important' },
];

const EMPTY_COPY = {
  all: 'No notifications yet. Activity on your Skill Share and Find Teammates posts will show up here.',
  unread: 'No unread notifications. You are all caught up.',
  important: 'No important notifications right now.',
};

export default function NotificationsPage() {
  const navigate = useNavigate();
  const outletContext = useOutletContext() || {};
  const { refreshNotificationsCount } = outletContext;

  const {
    items,
    nextCursor,
    filter,
    loading,
    loadingMore,
    error,
    loadList,
    changeFilter,
    loadMore,
    markRead,
    markAllRead,
    deleteNotification,
  } = useNotifications({
    enabled: true,
    poll: false,
    initialFilter: 'all',
    pageSize: 10,
  });

  useEffect(() => {
    loadList({ targetFilter: 'all', cursor: null, append: false });
  }, [loadList]);

  const handleSelect = async (item) => {
    if (!item.read) {
      await markRead(item.id);
      refreshNotificationsCount?.();
    }
    if (item.href) {
      navigate(item.href);
    }
  };

  const handleMarkRead = async (id) => {
    await markRead(id);
    refreshNotificationsCount?.();
  };

  const handleMarkAllRead = async () => {
    await markAllRead();
    refreshNotificationsCount?.();
  };

  const handleDelete = async (id) => {
    await deleteNotification(id);
    refreshNotificationsCount?.();
  };

  const hasUnread = items.some((i) => !i.read);

  return (
    <section className="cc-notif-page" aria-labelledby="notifications-page-title">
      <header className="cc-notif-page-header">
        <h1 id="notifications-page-title" className="text-page-title">
          Notifications
        </h1>

        {hasUnread && (
          <button
            type="button"
            className="cc-notif-retry-btn"
            onClick={handleMarkAllRead}
          >
            Mark all read
          </button>
        )}
      </header>

      <div className="cc-notif-tabs" role="tablist" aria-label="Filter notifications">
        {TABS.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`cc-notif-tab ${active ? 'is-active' : ''}`}
              onClick={() => changeFilter(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading && (
        <div className="cc-notif-skeleton-list" aria-busy="true">
          <div className="cc-notif-skeleton" />
          <div className="cc-notif-skeleton" />
          <div className="cc-notif-skeleton" />
        </div>
      )}

      {!loading && error && (
        <div className="cc-notif-state" role="alert">
          <p className="cc-notif-state-text">{error}</p>
          <button
            type="button"
            className="cc-notif-retry-btn"
            onClick={() =>
              loadList({ targetFilter: filter, cursor: null, append: false })
            }
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="cc-notif-state">
          <p className="cc-notif-state-text">{EMPTY_COPY[filter] || EMPTY_COPY.all}</p>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="cc-notif-list">
          {items.map((item) => (
            <NotificationItem
              key={item.id}
              item={item}
              onSelect={handleSelect}
              onMarkRead={handleMarkRead}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {!loading && !error && nextCursor && (
        <button
          type="button"
          className="cc-notif-load-more-btn"
          disabled={loadingMore}
          onClick={loadMore}
        >
          {loadingMore ? 'Loading...' : 'Load more'}
        </button>
      )}
    </section>
  );
}
