import React from 'react';

export default function NotificationBell({
  unreadCount = 0,
  open = false,
  onToggle,
  buttonRef,
}) {
  const badgeText = unreadCount > 9 ? '9+' : String(unreadCount);
  const ariaLabel =
    unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications';

  return (
    <button
      ref={buttonRef}
      type="button"
      className="stitch-notify-btn cc-notif-bell-btn"
      aria-label={ariaLabel}
      aria-expanded={open}
      aria-haspopup="dialog"
      aria-controls="cc-notifications-popover"
      onClick={onToggle}
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
      </svg>
      {unreadCount > 0 && (
        <span className="stitch-notify-badge" aria-hidden="true">
          {badgeText}
        </span>
      )}
    </button>
  );
}
