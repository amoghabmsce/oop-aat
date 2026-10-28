import React from 'react';
import { useAuth } from '../hooks/useAuth.js';

/**
 * Functional Admin Dashboard Page
 * Accessible only to accounts with role === 'admin'
 */
export default function AdminDashboardPage() {
  const { user } = useAuth();

  return (
    <section>
      <div
        className="skeleton-status-banner"
        style={{ borderColor: 'var(--color-primary)' }}
      >
        <strong>Admin Console</strong> — Restricted access granted to verified campus
        administrators.
      </div>

      <div className="skeleton-card">
        <h3>Campus Administration Overview</h3>
        <p style={{ color: 'var(--color-text-secondary)', marginTop: 'var(--space-2)' }}>
          Welcome, <strong>{user?.name}</strong> ({user?.email}). You hold administrator
          privileges.
        </p>
        <div style={{ marginTop: 'var(--space-4)' }}>
          <span
            className="skeleton-badge"
            style={{
              background: 'rgba(37, 99, 235, 0.15)',
              color: 'var(--color-primary)',
              fontWeight: 'bold',
            }}
          >
            Role: {user?.role?.toUpperCase()}
          </span>
          <span
            className="skeleton-badge"
            style={{
              background: 'rgba(22, 163, 74, 0.15)',
              color: 'var(--color-success)',
              fontWeight: 'bold',
              marginLeft: 'var(--space-2)',
            }}
          >
            Status: {user?.status?.toUpperCase() || 'ACTIVE'}
          </span>
        </div>
      </div>
    </section>
  );
}
