import React, { useEffect, useRef } from 'react';
import NotificationItem from './NotificationItem.jsx';

export default function NotificationDropdown({
  open,
  items = [],
  loading = false,
  error = '',
  unreadCount = 0,
  onClose,
  onRetry,
  onMarkAllRead,
  onSelectItem,
  onSeeAll,
  triggerRef,
}) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const firstFocusable = panelRef.current?.querySelector('button, a');
    firstFocusable?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
        triggerRef?.current?.focus();
      }
    };

    const handleClickOutside = (e) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target) &&
        !triggerRef?.current?.contains(e.target)
      ) {
        onClose?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose, open, triggerRef]);

  if (!open) return null;

  return (
    <div
      id="cc-notifications-popover"
      ref={panelRef}
      role="dialog"
      aria-label="Notifications"
      className="cc-notif-dropdown"
    >
      <div className="cc-notif-dropdown-header">
        <span className="cc-notif-dropdown-title">Notifications</span>
        {unreadCount > 0 && (
          <button type="button" className="cc-notif-text-btn" onClick={onMarkAllRead}>
            Mark all read
          </button>
        )}
      </div>

      <div className="cc-notif-dropdown-body">
        {loading && (
          <div className="cc-notif-skeleton-list" aria-busy="true">
            <div className="cc-notif-skeleton" />
            <div className="cc-notif-skeleton" />
            <div className="cc-notif-skeleton" />
          </div>
        )}

        {!loading && error && (
          <div className="cc-notif-state">
            <p className="cc-notif-state-text">{error}</p>
            <button type="button" className="cc-notif-retry-btn" onClick={onRetry}>
              Retry
            </button>
          </div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="cc-notif-state">
            <p className="cc-notif-state-text">You are all caught up.</p>
          </div>
        )}

        {!loading &&
          !error &&
          items.map((item) => (
            <NotificationItem key={item.id} item={item} compact onSelect={onSelectItem} />
          ))}
      </div>

      <div className="cc-notif-dropdown-footer">
        <button type="button" className="cc-notif-see-all-btn" onClick={onSeeAll}>
          See all notifications
        </button>
      </div>
    </div>
  );
}
