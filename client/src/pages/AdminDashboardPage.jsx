import React, { useEffect } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import '../styles/tokens.css';
import '../styles/text-styles.css';

/**
 * Functional Admin Dashboard Page
 * Accessible only to accounts with role === 'admin'
 */
export default function AdminDashboardPage() {
  const { user } = useAuth();

  useEffect(() => {
    document.title = 'Admin Console · Campus Connect';
  }, []);

  return (
    <section style={{ maxWidth: '960px', margin: '0 auto', padding: 'var(--space-6) var(--space-4)' }}>
      {/* Editorial Header */}
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <span
          style={{
            fontSize: 'var(--font-size-xs)',
            fontWeight: 700,
            color: 'var(--atlas-primary, #16766D)',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
          }}
        >
          CAMPUS ADMINISTRATION
        </span>
        <h1
          className="text-page-title"
          style={{
            marginTop: 'var(--space-1)',
            marginBottom: 'var(--space-2)',
          }}
        >
          Admin Console
        </h1>
        <p style={{ color: 'var(--atlas-text-muted-strong, #5B7270)', fontSize: 'var(--font-size-sm)', margin: 0 }}>
          System governance, campus moderation, and administrative controls.
        </p>
      </div>

      {/* Main Admin Card */}
      <div
        style={{
          backgroundColor: 'var(--atlas-surface, #FFFFFF)',
          border: '1px solid var(--atlas-border, #D2DFDA)',
          borderRadius: 'var(--radius-lg, 12px)',
          padding: 'var(--space-6)',
          boxShadow: 'var(--shadow-card, 0 2px 6px rgba(23, 76, 73, 0.04))',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-5)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <div>
            <h2
              style={{
                fontSize: 'var(--font-size-lg, 18px)',
                fontWeight: 600,
                color: 'var(--atlas-text, #174C49)',
                margin: 0,
              }}
            >
              Campus Administrator Overview
            </h2>
            <p style={{ color: 'var(--atlas-text-muted-strong, #5B7270)', fontSize: 'var(--font-size-sm)', marginTop: 'var(--space-1)', margin: 0 }}>
              Signed in as <strong>{user?.name || user?.fullName}</strong> ({user?.email}).
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: 'var(--radius-full, 9999px)',
                backgroundColor: 'var(--atlas-sky-surface, #EDF6F8)',
                color: 'var(--atlas-primary, #16766D)',
                fontSize: 'var(--font-size-xs, 12px)',
                fontWeight: 600,
              }}
            >
              Role: {user?.role?.toUpperCase()}
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: 'var(--radius-full, 9999px)',
                backgroundColor: 'var(--atlas-soft-green, #E3F1E7)',
                color: 'var(--atlas-success-text, #166534)',
                fontSize: 'var(--font-size-xs, 12px)',
                fontWeight: 600,
              }}
            >
              Status: {user?.status?.toUpperCase() || 'ACTIVE'}
            </span>
          </div>
        </div>

        <div
          style={{
            padding: 'var(--space-4)',
            backgroundColor: 'var(--atlas-bg, #FAFBF5)',
            border: '1px solid var(--atlas-border, #D2DFDA)',
            borderRadius: 'var(--radius-md, 8px)',
            fontSize: 'var(--font-size-sm, 14px)',
            color: 'var(--atlas-text, #174C49)',
            lineHeight: 1.5,
          }}
        >
          <strong>Notice:</strong> As a verified campus administrator, your actions apply across all departments. Deletion of posts or moderation flags are permanent and logged in campus audit records.
        </div>
      </div>
    </section>
  );
}
