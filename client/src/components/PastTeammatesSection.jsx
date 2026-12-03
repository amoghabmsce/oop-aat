import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import ConfirmModal from '../features/teammates/components/ConfirmModal.jsx';
import { profilePath } from '../utils/profilePath.js';

/**
 * Pure presentational section for Past Teammates on the Sessions page.
 */
export default function PastTeammatesSection({
  items,
  nextCursor,
  loading,
  loadingMore,
  error,
  searchQuery,
  onSearchChange,
  removingId,
  onRetry,
  onLoadMore,
  onRemove,
}) {
  const [confirmTarget, setConfirmTarget] = useState(null);

  const handleConfirmRemove = async () => {
    if (!confirmTarget) return;
    const targetId = confirmTarget.id;
    setConfirmTarget(null);
    await onRemove(targetId);
  };

  const showSearch = !loading && (items.length > 0 || searchQuery.trim().length > 0);

  return (
    <section
      className="past-teammates-section"
      aria-labelledby="past-teammates-heading"
    >
      <div className="sessions-section__head past-teammates__head">
        <div>
          <h2 id="past-teammates-heading" className="sessions-section__title">
            Past teammates
          </h2>
        </div>
        {showSearch && (
          <div className="past-teammates__search-wrap">
            <label htmlFor="past-teammates-search" className="sr-only">
              Search past teammates by name
            </label>
            <input
              id="past-teammates-search"
              type="search"
              className="past-teammates__search"
              placeholder="Search by teammate name"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        )}
      </div>

      {loading ? (
        <div className="past-teammates__skeleton-list" aria-busy="true" aria-label="Loading past teammates">
          <div className="past-teammates__skeleton-card" />
          <div className="past-teammates__skeleton-card" />
        </div>
      ) : error ? (
        <div className="sessions-empty" role="alert">
          <p className="sessions-empty__title">Unable to load past teammates</p>
          <p className="sessions-empty__copy">
            {error.message || 'There was a problem loading your past teammates.'}
          </p>
          <button
            type="button"
            className="sessions-btn-secondary mt-3"
            onClick={onRetry}
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <p className="past-teammates__empty-line">
          {searchQuery.trim()
            ? 'No past teammates match that name.'
            : 'No past teammates yet.'}
        </p>
      ) : (
        <>
          <div className="past-teammates__list">
            {items.map((entry) => (
              <article key={entry.id} className="past-teammates__card">
                <div className="past-teammates__card-head">
                  <div className="past-teammates__event-info">
                    <h3 className="past-teammates__event-name">{entry.eventName}</h3>
                    <p className="past-teammates__event-meta">
                      {entry.title} · {entry.eventDate}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="sessions-btn-ghost past-teammates__remove-btn"
                    aria-label={`Remove ${entry.eventName} from past teammates`}
                    disabled={removingId === entry.id}
                    onClick={() => setConfirmTarget(entry)}
                  >
                    {removingId === entry.id ? 'Removing…' : 'Remove'}
                  </button>
                </div>

                <ul className="past-teammates__members" aria-label={`Teammates from ${entry.eventName}`}>
                  {entry.teammates.map((tm) => {
                    const meta = [
                      tm.department,
                      tm.year ? `Year ${tm.year}` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ');

                    return (
                      <li key={tm.id} className="past-teammates__member-row">
                        <div className="past-teammates__member-main">
                          <Avatar
                            src={tm.avatar}
                            name={tm.name}
                            alt={tm.name}
                          />
                          <div className="past-teammates__member-text">
                            {tm.isFormer ? (
                              <span className="past-teammates__member-former">
                                {tm.name}
                              </span>
                            ) : (
                              <Link
                                to={profilePath(tm)}
                                className="past-teammates__member-link"
                              >
                                {tm.name}
                              </Link>
                            )}
                            {meta && (
                              <span className="past-teammates__member-meta">
                                {meta}
                              </span>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </article>
            ))}
          </div>

          {nextCursor && (
            <div className="past-teammates__load-more-wrap">
              <button
                type="button"
                className="sessions-btn-secondary"
                onClick={onLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title="Remove from past teammates?"
        message={
          confirmTarget
            ? `Remove "${confirmTarget.eventName}" from your past teammates list? This only removes it from your view.`
            : ''
        }
        confirmLabel="Remove"
        cancelLabel="Cancel"
        danger
        onConfirm={handleConfirmRemove}
        onCancel={() => setConfirmTarget(null)}
      />
    </section>
  );
}
