import React from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../Avatar.jsx';
import { profilePath } from '../../utils/profilePath.js';

function formatYearLabel(year) {
  if (!year) return '';
  const map = {
    '1st': 'Year 1',
    '2nd': 'Year 2',
    '3rd': 'Year 3',
    '4th': 'Year 4',
    Postgraduate: 'Postgraduate',
  };
  return map[year] || year;
}

export default function CopilotResultCard({
  item,
  onNavigate,
  onDismiss,
  compact = false,
}) {
  if (!item?.card) return null;
  const { kind, id, reason, card } = item;

  const isTeam = kind === 'team_post';
  const isSkill = kind === 'skill_post';
  const isPerson = kind === 'person';

  const badgeLabel = isTeam
    ? 'Team request'
    : isSkill
      ? card.type === 'learn'
        ? 'Skill share: Learn'
        : 'Skill share: Teach'
      : 'Collaborator';

  const targetPath = isTeam
    ? `/find-teammates/${id}`
    : isSkill
      ? `/skills/${id}`
      : profilePath(card || { id });

  const actionLabel = isTeam
    ? 'View team'
    : isSkill
      ? card.type === 'learn'
        ? 'View request'
        : 'View offer'
      : 'View profile';

  const person = isPerson ? card : card.author;
  const personName = person?.name || 'Campus Member';
  const personSubtitle = [formatYearLabel(person?.year), person?.department]
    .filter(Boolean)
    .join(' · ');

  const title = isPerson ? personName : card.title;
  const tags = isTeam
    ? card.skills || []
    : isSkill
      ? card.tags || []
      : [...(card.skillsITeach || []), ...(card.interests || [])];

  return (
    <article className={`copilot-result-card ${compact ? 'is-compact' : ''}`}>
      <div className="copilot-card-header">
        <div className="copilot-card-author">
          <Avatar
            src={person?.avatar}
            name={personName}
            size={36}
            className="copilot-card-avatar"
          />
          <div className="copilot-card-author-meta">
            <span className="copilot-card-author-name text-label">{personName}</span>
            {personSubtitle && (
              <span className="copilot-card-author-sub text-meta">{personSubtitle}</span>
            )}
          </div>
        </div>
        <span className="copilot-kind-badge text-badge">{badgeLabel}</span>
      </div>

      {reason && (
        <p className="copilot-card-reason text-meta">
          <svg
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z" />
          </svg>
          <span>{reason}</span>
        </p>
      )}

      {!isPerson && <h3 className="copilot-card-title text-card-title">{title}</h3>}
      {isPerson && card.headline && (
        <p className="copilot-card-headline text-small">{card.headline}</p>
      )}

      {tags.length > 0 && (
        <div className="copilot-card-tags">
          {tags.slice(0, 3).map((tag) => (
            <span key={tag} className="copilot-tag-pill text-badge">
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="copilot-card-actions">
        <Link
          to={targetPath}
          className="copilot-card-cta text-button"
          onClick={() => onNavigate && onNavigate(targetPath)}
        >
          <span>{actionLabel}</span>
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </Link>

        {onDismiss && (
          <button
            type="button"
            className="copilot-card-dismiss text-small"
            onClick={() => onDismiss(kind, id)}
            aria-label={`Not interested in ${title}`}
          >
            Not interested
          </button>
        )}
      </div>
    </article>
  );
}
