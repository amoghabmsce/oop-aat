import React from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../../../components/Avatar.jsx';
import { formatCalendarDate, formatRelativeTime } from '../constants.js';

export default function TeamCard({ post, myTeamCount = 0, onJoin, joining = false }) {
  const host = post.host || {};
  const isHost = post.viewerState === 'host';
  const isPending = post.viewerState === 'pending';
  const isMember = post.viewerState === 'member';
  const isDeclined = post.viewerState === 'declined';
  const isClosedOrExpired = Boolean(
    post.is_closed || post.is_expired || post.isClosed || post.isExpired
  );
  const isFull = Boolean(post.is_full || post.isFull);
  const isLimitReached =
    myTeamCount >= 3 && (!post.viewerState || post.viewerState === 'none');

  const roles = post.roles || [];
  const visibleRoles = roles.slice(0, 2);
  const remainingRoles = roles.length - visibleRoles.length;

  const skills = post.skills || [];
  const visibleSkills = skills.slice(0, 3);
  const remainingSkills = skills.length - visibleSkills.length;

  // Format host department and year: "Department · Year N"
  const formattedYear = host.year
    ? `Year ${String(host.year).replace(/[^0-9]/g, '') || host.year}`
    : '';
  const hostDepartmentYear = [host.department, formattedYear].filter(Boolean).join(' · ');
  const relativeTime = formatRelativeTime(post.created_at || post.createdAt);
  const hostMetaText = [hostDepartmentYear, relativeTime].filter(Boolean).join(' · ');

  // Up to 3 member avatars
  const members = post.members || [];
  const previewMembers = members.slice(0, 3);

  // Applicant count for host
  const applicantCount =
    post.applicant_count ??
    post.applicantCount ??
    (Array.isArray(post.applicants) ? post.applicants.length : null);

  const viewApplicantsLabel =
    applicantCount !== null && applicantCount !== undefined
      ? `View applicants (${applicantCount})`
      : 'View applicants';

  return (
    <article className="team-card">
      {/* 1. Host row */}
      <header className="team-card-header">
        <Avatar src={host.avatar} name={host.name} className="team-card-avatar" />
        <div className="team-card-host-meta">
          <strong className="team-card-host-name">
            {host.name || 'Anonymous Student'}
          </strong>
          <span className="team-card-host-sub">{hostMetaText}</span>
        </div>
        {isHost && <span className="team-badge-host">Your post</span>}
        {isClosedOrExpired && <span className="team-badge-closed">Closed</span>}
      </header>

      {/* 2. Event line */}
      <div className="team-card-event">
        <svg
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
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
        <span>{post.event_name || post.eventName}</span>
      </div>

      {/* 3. Title (Semibold 18px; stretched so whole card opens detail) */}
      <h3 className="team-card-title">
        <Link to={`/find-teammates/${post.id}`} className="team-card-title-link">
          {post.title}
        </Link>
      </h3>

      {/* 4. Two-line description */}
      <p className="team-card-description">{post.description}</p>

      {/* 5. Up to 2 role chips and "+N", up to 3 skill tags and "+N" */}
      {(visibleRoles.length > 0 || visibleSkills.length > 0) && (
        <div className="team-card-tags-area">
          {visibleRoles.map((role) => (
            <span key={role} className="team-role-chip">
              {role}
            </span>
          ))}
          {remainingRoles > 0 && (
            <span className="team-tag-more" title={roles.slice(2).join(', ')}>
              +{remainingRoles}
            </span>
          )}

          {visibleSkills.map((skill) => (
            <span key={skill} className="team-skill-tag">
              {skill}
            </span>
          ))}
          {remainingSkills > 0 && (
            <span className="team-tag-more" title={skills.slice(3).join(', ')}>
              +{remainingSkills}
            </span>
          )}
        </div>
      )}

      {/* 6. Meta row: "Apply by 12 Nov", "2 of 4 members", up to 3 member Avatars */}
      <div className="team-card-meta-row">
        <span>Apply by {formatCalendarDate(post.apply_by || post.applyBy)}</span>
        <span aria-hidden="true">·</span>
        <span>
          {post.member_count ?? post.memberCount ?? 1} of{' '}
          {post.team_size ?? post.teamSize} members
        </span>
        {previewMembers.length > 0 && (
          <div className="team-member-avatars" aria-label="Team members preview">
            {previewMembers.map((m, idx) => (
              <Avatar
                key={m.id || m._id || idx}
                src={m.avatar}
                name={m.name}
                alt={m.name || 'Member'}
                className="team-member-avatar-item"
              />
            ))}
          </div>
        )}
      </div>

      {/* 7. Footer button / status based on viewerState and flags */}
      <footer className="team-card-footer">
        {isHost ? (
          <Link
            to={`/find-teammates/${post.id}`}
            className="team-btn-secondary team-footer-btn"
          >
            {viewApplicantsLabel}
          </Link>
        ) : isDeclined ? (
          <span className="team-footer-status-text">Your request wasn't accepted</span>
        ) : isPending ? (
          <button type="button" disabled className="team-btn-disabled team-footer-btn">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            Request sent
          </button>
        ) : isMember ? (
          <button type="button" disabled className="team-btn-joined team-footer-btn">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            Joined
          </button>
        ) : isClosedOrExpired ? (
          <button type="button" disabled className="team-btn-disabled team-footer-btn">
            Closed
          </button>
        ) : isFull ? (
          <button type="button" disabled className="team-btn-disabled team-footer-btn">
            Team full
          </button>
        ) : isLimitReached ? (
          <div className="team-limit-helper-block">
            <button type="button" disabled className="team-btn-disabled team-footer-btn">
              Request to join
            </button>
            <span className="team-limit-warning" role="status">
              You're in 3 teams. Leave one to join another.
            </span>
          </div>
        ) : (
          <button
            type="button"
            className="team-btn-primary team-footer-btn"
            disabled={joining}
            onClick={() => onJoin && onJoin(post.id)}
          >
            {joining ? 'Sending...' : 'Request to join'}
          </button>
        )}
      </footer>
    </article>
  );
}
