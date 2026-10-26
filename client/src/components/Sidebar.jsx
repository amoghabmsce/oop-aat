import React from 'react';
import { useHealth } from '../hooks/useHealth.js';

/**
 * Functional skeleton sidebar
 */
export default function Sidebar() {
  const { health, loading, error } = useHealth();

  return (
    <aside className="skeleton-sidebar">
      <div className="skeleton-sidebar-section">
        <h4 className="skeleton-sidebar-title">Server Connection</h4>
        <div style={{ fontSize: 'var(--font-size-xs)' }}>
          {loading && <p>Checking backend...</p>}
          {error && <p style={{ color: 'var(--color-danger)' }}>Backend Offline</p>}
          {health && (
            <div>
              <p style={{ color: 'var(--color-success)' }}>Backend Connected (200 OK)</p>
              <p>Database: {health.database?.state}</p>
              <p>Uptime: {health.uptimeSeconds}s</p>
            </div>
          )}
        </div>
      </div>

      <div className="skeleton-sidebar-section">
        <h4 className="skeleton-sidebar-title">Quick Navigation</h4>
        <ul style={{ listStyle: 'none', fontSize: 'var(--font-size-sm)' }}>
          <li style={{ marginBottom: 'var(--space-2)' }}># general</li>
          <li style={{ marginBottom: 'var(--space-2)' }}># python-learners</li>
          <li style={{ marginBottom: 'var(--space-2)' }}># hackathons-2026</li>
        </ul>
      </div>

      <div className="skeleton-sidebar-section">
        <h4 className="skeleton-sidebar-title">Architecture Status</h4>
        <p
          style={{
            fontSize: 'var(--font-size-xs)',
            color: 'var(--color-text-secondary)',
          }}
        >
          Step 0: Monorepo Foundation & Skeletons Active
        </p>
      </div>
    </aside>
  );
}
