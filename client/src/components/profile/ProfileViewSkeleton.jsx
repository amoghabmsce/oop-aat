import React from 'react';

export default function ProfileViewSkeleton() {
  return (
    <div className="profile-view-skeleton" aria-label="Loading profile" aria-busy="true">
      <section className="profile-card profile-skeleton-header">
        <span className="profile-skeleton-circle" />
        <div className="profile-skeleton-lines">
          <span />
          <span />
          <span />
        </div>
      </section>
      <section className="profile-card profile-skeleton-card"><span /></section>
      <section className="profile-card profile-skeleton-card"><span /></section>
    </div>
  );
}
