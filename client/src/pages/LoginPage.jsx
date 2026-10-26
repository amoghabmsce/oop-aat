import React from 'react';

/**
 * Functional skeleton for Login & Registration (Phase 1)
 */
export default function LoginPage() {
  return (
    <section style={{ maxWidth: '400px', margin: '0 auto' }}>
      <div className="skeleton-status-banner">
        <strong>Auth System Skeleton (Step 0)</strong> — Form logic and JWT cookies will
        be integrated in Phase 1.
      </div>

      <div className="skeleton-card">
        <h2>Sign In / Register</h2>
        <form
          onSubmit={(e) => e.preventDefault()}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-3)',
            marginTop: 'var(--space-4)',
          }}
        >
          <div>
            <label
              style={{
                display: 'block',
                fontSize: 'var(--font-size-sm)',
                marginBottom: 'var(--space-1)',
              }}
            >
              Email Address
            </label>
            <input
              type="email"
              placeholder="student@campus.edu"
              disabled
              style={{ width: '100%', padding: 'var(--space-2)' }}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: 'var(--font-size-sm)',
                marginBottom: 'var(--space-1)',
              }}
            >
              Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              disabled
              style={{ width: '100%', padding: 'var(--space-2)' }}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: 'var(--font-size-sm)',
                marginBottom: 'var(--space-1)',
              }}
            >
              Role
            </label>
            <select disabled style={{ width: '100%', padding: 'var(--space-2)' }}>
              <option value="student">Student</option>
              <option value="faculty">Faculty</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <button
            type="button"
            disabled
            style={{ padding: 'var(--space-2)', marginTop: 'var(--space-2)' }}
          >
            Sign In (Enabled in Step 1)
          </button>
        </form>
      </div>
    </section>
  );
}
