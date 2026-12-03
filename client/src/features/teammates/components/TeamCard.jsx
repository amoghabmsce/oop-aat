import React from 'react';
import { useNavigate } from 'react-router-dom';
import Avatar from '../../../components/Avatar.jsx';
import { profilePath } from '../../../utils/profilePath.js';
import { formatDaysRemaining } from '../constants.js';

export default function TeamCard({ post, onDraftClick }) {
  const navigate = useNavigate();
  const host = post?.host || {};
  const isHost = post?.viewerState === 'host';
  const isDraft = post?.status === 'draft';
  const isClosedOrExpired = Boolean(
    post?.is_closed || post?.is_expired || post?.isClosed || post?.isExpired
  );

  const formattedYear = host.year
    ? `Year ${String(host.year).replace(/[^0-9]/g, '') || host.year}`
    : '';
  const hostDepartmentYear =
    [formattedYear, host.department].filter(Boolean).join(' · ') ||
    host.department ||
    'Student';

  const memberCount = post?.member_count ?? post?.memberCount ?? 1;
  const teamSize = post?.team_size ?? post?.teamSize ?? 4;
  const daysText = formatDaysRemaining(post?.apply_by || post?.applyBy);

  const handleCardClick = () => {
    if (isDraft && onDraftClick) {
      onDraftClick(post);
      return;
    }
    navigate(`/find-teammates/${post.id}`);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCardClick();
    }
  };

  const handleProfileClick = (e) => {
    e.stopPropagation();
    if (host.id || host.username) {
      navigate(profilePath(host));
    } else {
      navigate('/profile');
    }
  };

  return (
    <article
      className="team-feed-card"
      onClick={handleCardClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Team request: ${post.title}`}
    >
      <div className="team-card-top-content">
        {/* 1. Header with Host trigger and Category/Host Badge */}
        <header className="team-card-header-row">
          <div
            className="team-card-host-trigger"
            onClick={handleProfileClick}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleProfileClick(e);
            }}
            tabIndex={0}
            role="link"
            aria-label={`View ${host.name || 'creator'}'s profile`}
          >
            <Avatar
              src={host.avatar}
              name={host.name}
              className="team-card-avatar"
            />
            <div className="team-card-host-meta">
              <span className="team-card-host-name">
                {host.name || 'Anonymous Student'}
              </span>
              <span className="team-card-host-sub">{hostDepartmentYear}</span>
            </div>
          </div>

          <div className="team-card-badge-wrap">
            {isDraft ? (
              <span className="team-badge-pill team-badge-draft">Draft</span>
            ) : isHost ? (
              <span className="team-badge-pill team-badge-my-post">Your post</span>
            ) : (
              <span className="team-badge-pill team-badge-category">
                {post.category || 'Hackathon team'}
              </span>
            )}
          </div>
        </header>

        {/* 2. Title & Event Meta */}
        <div className="team-card-body-content">
          <h2 className="team-card-title">{post.title}</h2>
          <div className="team-card-subline">
            <span className="team-badge-event">
              {post.event_name || post.eventName}
            </span>
            <span className="team-subline-dot" aria-hidden="true">•</span>
            <span className="team-card-track">
              {post.track || post.category || 'Project track'}
            </span>
          </div>

          {post.description && (
            <p className="team-card-description">{post.description}</p>
          )}

          {Array.isArray(post.skills) && post.skills.length > 0 && (
            <div className="team-card-skills-row" aria-label="Required skills">
              {post.skills.slice(0, 3).map((sk) => (
                <span key={sk} className="team-skill-chip-sm">
                  {sk}
                </span>
              ))}
              {post.skills.length > 3 && (
                <span className="team-skill-chip-sm team-skill-more">
                  +{post.skills.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. Footer with Deadline & Occupancy */}
      <footer className="team-card-footer-strip">
        {isDraft ? (
          <span className="team-card-deadline team-draft-status-text">
            <svg
              className="team-deadline-icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            <span>Saved Draft · Click to edit</span>
          </span>
        ) : (
          <span
            className={`team-card-deadline ${
              isClosedOrExpired ? 'is-closed' : ''
            }`}
          >
            <svg
              className="team-deadline-icon"
              width="16"
              height="16"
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
            <span>{daysText}</span>
          </span>
        )}

        <div className="team-card-footer-right">
          <span className="team-card-occupancy">
            {memberCount} of {teamSize} members
          </span>
          <svg
            className="team-card-arrow"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </div>
      </footer>
    </article>
  );
}
