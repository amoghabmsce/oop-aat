import React from 'react';

/**
 * Functional skeleton for Hackathon Teammate Finder (Phase 6)
 */
export default function HackathonFinderPage() {
  return (
    <section>
      <div className="skeleton-status-banner">
        <strong>Hackathon Teammate Finder Skeleton (Step 0)</strong> — Team creation and
        application workflows will be implemented in Phase 6.
      </div>

      <div className="skeleton-card">
        <h3>Post Hackathon Team Requirements</h3>
        <p
          style={{
            fontSize: 'var(--font-size-sm)',
            color: 'var(--color-text-secondary)',
            marginTop: 'var(--space-1)',
          }}
        >
          Need a frontend designer, UI/UX specialist, or backend engineer? Post your
          team's vacancy here.
        </p>
        <button
          type="button"
          disabled
          style={{
            marginTop: 'var(--space-3)',
            padding: 'var(--space-2) var(--space-4)',
          }}
        >
          + Create Team Listing (Phase 6)
        </button>
      </div>

      <div className="skeleton-card">
        <h4>Team Listing Example: AI Campus Assistant (Hackathon 2026)</h4>
        <p style={{ marginTop: 'var(--space-2)', fontSize: 'var(--font-size-sm)' }}>
          Building an intelligent campus event recommendation engine. Looking for creative
          frontend teammates!
        </p>
        <div style={{ marginTop: 'var(--space-3)' }}>
          <strong>Roles Needed:</strong>
          <span className="skeleton-badge">Frontend Designer</span>
          <span className="skeleton-badge">Basic UI/UX</span>
        </div>
        <button
          type="button"
          disabled
          style={{
            marginTop: 'var(--space-3)',
            padding: 'var(--space-1) var(--space-3)',
          }}
        >
          Apply to Join / Notify Team (Phase 6)
        </button>
      </div>
    </section>
  );
}
