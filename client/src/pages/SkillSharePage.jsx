import React from 'react';

/**
 * Functional skeleton for Skill Share (Peer Learning Matcher) (Phase 5)
 */
export default function SkillSharePage() {
  return (
    <section>
      <div className="skeleton-status-banner">
        <strong>Skill Share Skeleton (Step 0)</strong> — Matching algorithms and contact
        requests will be implemented in Phase 5.
      </div>

      <div className="skeleton-card">
        <h3>Find a Peer Mentor / Skill Match</h3>
        <p
          style={{
            fontSize: 'var(--font-size-sm)',
            color: 'var(--color-text-secondary)',
            margin: 'var(--space-2) 0',
          }}
        >
          Search for students who know a skill you want to learn, or find peers looking
          for guidance in your area of expertise.
        </p>

        <div
          style={{ display: 'flex', gap: 'var(--space-2)', margin: 'var(--space-3) 0' }}
        >
          <input
            type="text"
            placeholder="Search skill (e.g. Python, Figma, React)..."
            disabled
            style={{ flex: 1, padding: 'var(--space-2)' }}
          />
          <button
            type="button"
            disabled
            style={{ padding: 'var(--space-2) var(--space-4)' }}
          >
            Filter (Phase 5)
          </button>
        </div>
      </div>

      <div className="skeleton-card">
        <h4>Matching Candidate Example</h4>
        <p
          style={{
            fontSize: 'var(--font-size-sm)',
            color: 'var(--color-text-secondary)',
            marginTop: 'var(--space-1)',
          }}
        >
          Candidate: Priya S. (Junior, Data Science)
        </p>
        <p style={{ marginTop: 'var(--space-2)' }}>
          <strong>Offers:</strong> <span className="skeleton-badge">Python</span>{' '}
          <span className="skeleton-badge">PyTorch</span>
        </p>
        <p style={{ marginTop: 'var(--space-1)' }}>
          <strong>Wants:</strong> <span className="skeleton-badge">React</span>
        </p>
        <button
          type="button"
          disabled
          style={{
            marginTop: 'var(--space-3)',
            padding: 'var(--space-1) var(--space-3)',
          }}
        >
          Request to Connect (Phase 5)
        </button>
      </div>
    </section>
  );
}
