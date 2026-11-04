import React from 'react';

export default function SkillSkeleton({ count = 3 }) {
  const items = Array.from({ length: count }, (_, i) => i);

  return (
    <div className="skill-card-grid" aria-label="Loading skills..." aria-busy="true">
      {items.map((key) => (
        <div key={key} className="skill-card skill-card--skeleton">
          <div className="skill-card__header">
            <div className="skill-skeleton-avatar" />
            <div className="skill-skeleton-author-info">
              <div className="skill-skeleton-line skill-skeleton-line--short" />
              <div className="skill-skeleton-line skill-skeleton-line--subtle" />
            </div>
          </div>
          <div className="skill-skeleton-line skill-skeleton-line--title" />
          <div className="skill-card__meta-row">
            <div className="skill-skeleton-chip" />
            <div className="skill-skeleton-chip" />
          </div>
          <div className="skill-skeleton-line skill-skeleton-line--body" />
          <div className="skill-skeleton-line skill-skeleton-line--body-short" />
          <div className="skill-card__footer">
            <div className="skill-skeleton-btn" />
          </div>
        </div>
      ))}
    </div>
  );
}

