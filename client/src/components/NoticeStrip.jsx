import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

function isDismissedInSession(id) {
  if (!id) return true;
  try {
    return window.sessionStorage.getItem(`notice-strip:${id}`) === 'dismissed';
  } catch {
    return false;
  }
}

export default function NoticeStrip({ notice, onDismiss }) {
  const [dismissedId, setDismissedId] = useState(() => {
    if (!notice?.id) return null;
    return isDismissedInSession(notice.id) ? notice.id : null;
  });

  useEffect(() => {
    if (notice?.id) {
      if (isDismissedInSession(notice.id)) {
        setDismissedId(notice.id);
      } else {
        setDismissedId(null);
      }
    }
  }, [notice?.id]);

  if (!notice || !notice.text || dismissedId === notice.id) {
    return null;
  }

  const handleDismiss = () => {
    try {
      window.sessionStorage.setItem(`notice-strip:${notice.id}`, 'dismissed');
    } catch {
      // Session storage is optional
    }
    setDismissedId(notice.id);
    if (onDismiss) {
      onDismiss(notice.id);
    }
  };

  return (
    <aside className="home-notice-banner" role="status" aria-live="polite">
      <div className="home-notice-content">
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <span className="home-notice-text">{notice.text}</span>
        {notice.href && (
          <Link
            to={notice.href}
            className="home-notice-link"
            style={{
              color: 'var(--atlas-primary)',
              fontWeight: 600,
              textDecoration: 'underline',
              marginLeft: 'var(--space-2)',
            }}
          >
            View
          </Link>
        )}
      </div>
      <button
        type="button"
        className="home-notice-dismiss"
        aria-label="Dismiss notice"
        onClick={handleDismiss}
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
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </aside>
  );
}
