import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ padding: '32px', textAlign: 'center' }}>
        <div style={{ color: '#5B7270', fontSize: '14px' }}>Checking authentication...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user && !user.username && location.pathname !== '/choose-id') {
    return <Navigate to="/choose-id" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return (
      <div
        style={{
          maxWidth: '540px',
          margin: '40px auto',
          padding: '28px',
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          border: '1px solid #D2DFDA',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.04)',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '4px 10px',
            borderRadius: '6px',
            backgroundColor: '#FDECEA',
            color: '#B3261E',
            fontSize: '12px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            marginBottom: '14px',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          Restricted Campus Access
        </div>
        <h3
          style={{
            fontSize: '20px',
            fontWeight: 700,
            color: '#174C49',
            marginBottom: '8px',
          }}
        >
          Administrator Privileges Required
        </h3>
        <p style={{ fontSize: '14px', color: '#5B7270', lineHeight: 1.5, marginBottom: '20px' }}>
          Your signed-in account (<strong>{user?.email}</strong>) has the role of{' '}
          <strong>{user?.role || 'student'}</strong>. This administration area is reserved strictly for designated campus administrators.
        </p>
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            backgroundColor: '#16766D',
            color: '#FFFFFF',
            borderRadius: '8px',
            textDecoration: 'none',
            fontSize: '14px',
            fontWeight: 600,
            transition: 'background-color 150ms ease',
          }}
        >
          &larr; Return to Home Feed
        </Link>
      </div>
    );
  }

  return children;
}
