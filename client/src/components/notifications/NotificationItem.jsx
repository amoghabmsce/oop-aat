import React from 'react';
import Avatar from '../Avatar.jsx';
import { formatRelativeTime } from '../../utils/date.js';

function formatExactIstTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  try {
    return d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return d.toISOString();
  }
}

export default function NotificationItem({
  item,
  compact = false,
  onSelect,
  onMarkRead,
  onDelete,
}) {
  const isImportant = item.priority === 'important';
  const isUnread = !item.read;
  const tone = item.tone || 'info';
  const relativeTime = formatRelativeTime(item.createdAt);
  const exactTime = formatExactIstTime(item.createdAt);

  const badgeLabel =
    tone === 'action-needed' ? 'Needs your response' : isImportant ? 'Important' : '';

  const srPrefix = [isImportant ? 'Important' : '', isUnread ? 'Unread' : '']
    .filter(Boolean)
    .join(', ');
  const itemAriaLabel = `${srPrefix ? `${srPrefix}: ` : ''}${item.text}${relativeTime ? `, ${relativeTime}` : ''}`;

  return (
    <article
      className={[
        'cc-notif-item',
        isImportant ? 'is-important' : 'is-normal',
        `tone-${tone}`,
        isUnread ? 'is-unread' : 'is-read',
        compact ? 'is-compact' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        type="button"
        className="cc-notif-main-btn"
        aria-label={itemAriaLabel}
        onClick={() => onSelect?.(item)}
      >
        <div className="cc-notif-avatar-wrap">
          {item.actor ? (
            <Avatar
              src={item.actor.avatarUrl}
              name={item.actor.name}
              className="cc-notif-avatar"
            />
          ) : (
            <span className="cc-notif-system-icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
              </svg>
            </span>
          )}
        </div>

        <div className="cc-notif-body">
          {(isImportant || isUnread) && (
            <div className="cc-notif-meta-top">
              {isImportant && (
                <span className={`cc-notif-priority-pill tone-${tone}`}>
                  <svg
                    viewBox="0 0 24 24"
                    width="13"
                    height="13"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{badgeLabel}</span>
                </span>
              )}
              {isUnread && (
                <span className="cc-notif-unread-pill" aria-hidden="true">
                  <span className="cc-notif-unread-dot" />
                  Unread
                </span>
              )}
            </div>
          )}

          <p className="cc-notif-text">{item.text}</p>

          <time
            className="cc-notif-time"
            dateTime={item.createdAt}
            title={exactTime}
            aria-label={exactTime || relativeTime}
          >
            {relativeTime}
          </time>
        </div>
      </button>

      {!compact && (
        <div className="cc-notif-actions">
          {isUnread && (
            <button
              type="button"
              className="cc-notif-icon-btn"
              aria-label={`Mark notification read: ${item.text}`}
              title="Mark as read"
              onClick={() => onMarkRead?.(item.id)}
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
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </button>
          )}
          <button
            type="button"
            className="cc-notif-icon-btn cc-notif-delete-btn"
            aria-label={`Delete notification: ${item.text}`}
            title="Delete notification"
            onClick={() => onDelete?.(item.id)}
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
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14H6L5 6" />
              <path d="M10 11v6M14 11v6" />
            </svg>
          </button>
        </div>
      )}
    </article>
  );
}
