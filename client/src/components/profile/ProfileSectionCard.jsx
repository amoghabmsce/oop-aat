import React from 'react';

export default function ProfileSectionCard({
  eyebrow,
  title,
  children,
  empty,
  onAdd,
  className = '',
}) {
  return (
    <section className={`profile-card ${className}`} aria-label={title}>
      <div className="profile-card-heading">
        <div>
          {eyebrow && <span className="profile-eyebrow">{eyebrow}</span>}
          <h2>{title}</h2>
        </div>
      </div>
      {empty ? (
        <div className="profile-empty">
          <p>{empty}</p>
          {onAdd && (
            <button type="button" className="profile-button-secondary" onClick={onAdd}>
              Add
            </button>
          )}
        </div>
      ) : children}
    </section>
  );
}
