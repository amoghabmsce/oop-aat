import React from 'react';

/**
 * Functional skeleton for Profile & Niche Skills Management (Phase 3)
 */
export default function ProfilePage() {
  return (
    <section>
      <div className="skeleton-status-banner">
        <strong>Profile & Niche Skeleton (Step 0)</strong> — Profile editing and skill
        tags will be activated in Phase 3.
      </div>

      <div className="skeleton-card">
        <h3>User Profile</h3>
        <p style={{ color: 'var(--color-text-secondary)', marginTop: 'var(--space-1)' }}>
          Name: Alex Student | Role: Student | Dept: Computer Science (2026)
        </p>
      </div>

      <div className="skeleton-card">
        <h3>My Niche & Skills (Skill Share Profile)</h3>
        <p
          style={{
            fontSize: 'var(--font-size-sm)',
            color: 'var(--color-text-secondary)',
            marginBottom: 'var(--space-3)',
          }}
        >
          Update the skills you know to mentor others, and specify skills you want to
          learn so the platform can pair you with peers.
        </p>

        <div style={{ marginBottom: 'var(--space-4)' }}>
          <h4 style={{ fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-2)' }}>
            Skills I Know / Can Share:
          </h4>
          <div>
            <span className="skeleton-badge">Python</span>
            <span className="skeleton-badge">Data Structures</span>
            <span className="skeleton-badge">FastAPI</span>
          </div>
        </div>

        <div>
          <h4 style={{ fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-2)' }}>
            Skills I Want to Learn:
          </h4>
          <div>
            <span className="skeleton-badge">React</span>
            <span className="skeleton-badge">UI/UX Design</span>
          </div>
        </div>
      </div>
    </section>
  );
}
