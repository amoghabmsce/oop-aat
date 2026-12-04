import React from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../Avatar.jsx';
import SkillCard from '../../features/skillshare/components/SkillCard.jsx';
import TeamCard from '../../features/teammates/components/TeamCard.jsx';
import { profilePath } from '../../utils/profilePath.js';

/**
 * Pure presentational Created & Ongoing posts section on ProfilePage.
 * Reuses SkillCard and TeamCard without duplicating card markup.
 */
export default function ProfilePostsSection({
  section,
  onSectionChange,
  kind,
  onKindChange,
  items,
  nextCursor,
  loading,
  loadingMore,
  error,
  onRetry,
  onLoadMore,
  own,
  hideTitle = false,
}) {
  return (
    <section
      className="profile-section-card"
      aria-labelledby={hideTitle ? undefined : 'profile-posts-heading'}
      aria-label={hideTitle ? 'Activity' : undefined}
    >
      <div className="profile-posts-header">
        {!hideTitle && (
          <h2 id="profile-posts-heading" className="profile-section-title">
            Activity
          </h2>
        )}
        <div className="profile-posts-tabs" role="tablist" aria-label="Profile posts section">
          <button
            type="button"
            role="tab"
            aria-selected={section === 'created'}
            className={`profile-posts-tab${section === 'created' ? ' is-active' : ''}`}
            onClick={() => onSectionChange('created')}
          >
            Created
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'ongoing'}
            className={`profile-posts-tab${section === 'ongoing' ? ' is-active' : ''}`}
            onClick={() => onSectionChange('ongoing')}
          >
            Ongoing
          </button>
        </div>
      </div>

      {section === 'created' && (
        <div className="profile-posts-chips">
          {[
            { id: 'all', label: 'All' },
            { id: 'skills', label: 'Skill Share' },
            { id: 'teams', label: 'Teams' },
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              aria-pressed={kind === chip.id}
              className={`profile-posts-chip${kind === chip.id ? ' is-active' : ''}`}
              onClick={() => onKindChange(chip.id)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="profile-posts-loading" aria-busy="true">
          <p className="profile-empty-copy">Loading posts…</p>
        </div>
      ) : error ? (
        <div className="profile-posts-error" role="alert">
          <p className="profile-empty-copy">{error.message || 'Could not load posts.'}</p>
          <button type="button" className="profile-button-secondary" onClick={onRetry}>
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <p className="profile-empty-copy">
          {section === 'ongoing'
            ? own
              ? 'You have no ongoing teams right now.'
              : 'No ongoing teams right now.'
            : own
              ? 'You have not created any posts yet.'
              : 'No posts created yet.'}
        </p>
      ) : (
        <div className="profile-posts-list">
          {items.map((item) => {
            if (item.kind === 'skill') {
              return <SkillCard key={`skill-${item.id}`} post={item} />;
            }
            return (
              <div key={`team-${item.id}`} className="profile-team-wrap">
                {section === 'ongoing' && item.profileRole && (
                  <div className="profile-ongoing-meta">
                    <span className="profile-badge">
                      {item.profileRole === 'host' ? 'Host' : 'Member'}
                    </span>
                    {Array.isArray(item.teammates) && item.teammates.length > 0 && (
                      <div className="profile-ongoing-teammates">
                        {item.teammates.map((tm) => (
                          <Link
                            key={tm.id}
                            to={profilePath(tm)}
                            title={tm.name}
                            aria-label={`View ${tm.name}'s profile`}
                            className="profile-ongoing-teammate-link"
                          >
                            <Avatar src={tm.avatar} name={tm.name} alt={tm.name} />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <TeamCard post={item} />
              </div>
            );
          })}

          {nextCursor && (
            <div className="profile-posts-loadmore">
              <button
                type="button"
                className="profile-button-secondary"
                onClick={onLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
