import React from 'react';

/**
 * Functional skeleton for Home Feed (Phase 4)
 */
export default function HomePage() {
  return (
    <section>
      <div className="skeleton-status-banner">
        <strong>Home Feed Skeleton (Step 0)</strong> — Ready for live feed components in
        Phase 4.
      </div>

      <div className="skeleton-card">
        <h3>Create Post Placeholder</h3>
        <p style={{ color: 'var(--color-text-secondary)', marginTop: 'var(--space-2)' }}>
          Input box for sharing ideas, questions, or announcements with the campus.
        </p>
      </div>

      <div className="skeleton-card">
        <h4>Sample Post: Welcome to Campus Connect</h4>
        <p style={{ marginTop: 'var(--space-2)' }}>
          This is an unstyled functional placeholder representing posts in the campus
          community feed.
        </p>
        <div style={{ marginTop: 'var(--space-3)' }}>
          <span className="skeleton-badge">#welcome</span>
          <span className="skeleton-badge">#campus</span>
        </div>
      </div>
    </section>
  );
}
