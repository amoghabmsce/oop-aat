import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Avatar from '../../../components/Avatar.jsx';
import { formatRelativeTime } from '../constants.js';

export default function SkillCard({
  post,
  onRequestClick,
  limitReached = false,
  isMyPostView = false,
  onCloseClick,
  onReopenClick,
  onDeleteClick,
}) {
  const navigate = useNavigate();
  if (!post) return null;

  const {
    id,
    type, // 'teach' | 'learn'
    title,
    category,
    tags = [],
    description,
    availability,
    status, // 'open' | 'closed'
    author,
    viewerState = 'none', // 'author' | 'none' | 'pending' | 'confirmed' | 'declined'
    requestCount = 0,
    createdAt,
  } = post;

  const visibleTags = tags.slice(0, 3);
  const extraTagCount = tags.length - 3;
  const isClosed = status === 'closed';
  const isAuthor = viewerState === 'author';

  const authorSubtitle = [
    author?.department,
    author?.year ? `Year ${author.year.replace(/[^0-9]/g, '') || author.year}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const renderCardFooter = () => {
    if (isMyPostView) {
      return (
        <div className="skill-card__footer skill-card__footer--my-post">
          <div className="skill-card__my-post-meta">
            <span className={`skill-badge skill-badge--status-${status}`} role="status">
              {isClosed ? (
                <>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                  </svg>
                  Closed
                </>
              ) : (
                <>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  Open
                </>
              )}
            </span>
            <Link
              to={`/skills/mine?tab=requests`}
              className="skill-card__requests-link"
              onClick={(e) => e.stopPropagation()}
            >
              Requests ({requestCount})
            </Link>
          </div>
          <div className="skill-card__author-actions">
            {isClosed ? (
              <button
                type="button"
                className="skill-btn skill-btn--secondary-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onReopenClick?.(post);
                }}
              >
                Reopen
              </button>
            ) : (
              <button
                type="button"
                className="skill-btn skill-btn--secondary-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseClick?.(post);
                }}
              >
                Close
              </button>
            )}
            <button
              type="button"
              className="skill-btn skill-btn--danger-sm"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteClick?.(post);
              }}
            >
              Delete
            </button>
          </div>
        </div>
      );
    }

    if (isClosed) {
      return (
        <div className="skill-card__footer">
          <span className="skill-badge skill-badge--closed">
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
            </svg>
            Closed
          </span>
          <button
            type="button"
            disabled
            className="skill-btn skill-btn--disabled"
            aria-disabled="true"
          >
            Closed
          </button>
        </div>
      );
    }

    if (isAuthor) {
      return (
        <div className="skill-card__footer">
          <button
            type="button"
            className="skill-btn skill-btn--secondary"
            onClick={(e) => {
              e.stopPropagation();
              navigate('/skills/mine?tab=requests');
            }}
          >
            Requests ({requestCount})
          </button>
        </div>
      );
    }

    if (viewerState === 'confirmed') {
      return (
        <div className="skill-card__footer">
          <button
            type="button"
            className="skill-btn skill-btn--primary"
            onClick={(e) => {
              e.stopPropagation();
              navigate('/skills/mine?tab=confirmed');
            }}
          >
            Open connection
          </button>
        </div>
      );
    }

    if (viewerState === 'pending') {
      return (
        <div className="skill-card__footer">
          <button
            type="button"
            disabled
            className="skill-btn skill-btn--pending"
            aria-disabled="true"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              aria-hidden="true"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            Request sent
          </button>
        </div>
      );
    }

    if (viewerState === 'declined') {
      return (
        <div className="skill-card__footer">
          <span className="skill-card__declined-text">Your request wasn't accepted</span>
        </div>
      );
    }

    // viewerState === 'none'
    if (limitReached) {
      return (
        <div className="skill-card__footer skill-card__footer--limit">
          <button
            type="button"
            disabled
            className="skill-btn skill-btn--disabled"
            aria-disabled="true"
          >
            {type === 'learn' ? 'Offer to help' : 'Request to connect'}
          </button>
          <span className="skill-card__limit-hint" role="status">
            You have too many pending requests. Wait for a reply or cancel one.
          </span>
        </div>
      );
    }

    return (
      <div className="skill-card__footer">
        <button
          type="button"
          className="skill-btn skill-btn--primary"
          onClick={(e) => {
            e.stopPropagation();
            onRequestClick?.(post);
          }}
        >
          {type === 'learn' ? 'Offer to help' : 'Request to connect'}
        </button>
      </div>
    );
  };

  return (
    <article className="skill-card">
      <div className="skill-card__header">
        <Avatar
          src={author?.avatar}
          name={author?.name || 'User'}
          className="skill-card__avatar"
        />
        <div className="skill-card__author-info">
          <span className="skill-card__author-name">{author?.name}</span>
          <span className="skill-card__author-meta">
            {authorSubtitle}
            {authorSubtitle && createdAt && ' · '}
            {formatRelativeTime(createdAt)}
          </span>
        </div>
      </div>

      <div className="skill-card__title-row">
        <h3 className="skill-card__title">
          <Link to={`/skills/${id}`} className="skill-card__title-link">
            {title}
          </Link>
        </h3>
      </div>

      <div className="skill-card__badges-row">
        <span className={`skill-badge skill-badge--type-${type}`}>
          {type === 'teach' ? (
            <>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                aria-hidden="true"
              >
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
              </svg>
              Can teach
            </>
          ) : (
            <>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                aria-hidden="true"
              >
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
              Wants to learn
            </>
          )}
        </span>
        <span className="skill-badge skill-badge--category">{category}</span>
      </div>

      {tags.length > 0 && (
        <div className="skill-card__tags-row">
          {visibleTags.map((tag) => (
            <span key={tag} className="skill-card__tag">
              {tag}
            </span>
          ))}
          {extraTagCount > 0 && (
            <span className="skill-card__tag skill-card__tag--more">
              +{extraTagCount}
            </span>
          )}
        </div>
      )}

      <p className="skill-card__description">{description}</p>

      {availability && (
        <div className="skill-card__availability">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span>{availability}</span>
        </div>
      )}

      {renderCardFooter()}
    </article>
  );
}
