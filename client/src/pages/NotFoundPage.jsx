import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../styles/tokens.css';
import '../styles/text-styles.css';

export default function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page Not Found · Campus Connect';
  }, []);

  return (
    <div
      style={{
        maxWidth: '520px',
        margin: '60px auto',
        padding: '36px 28px',
        textAlign: 'center',
        backgroundColor: 'var(--atlas-surface, #FFFFFF)',
        borderRadius: 'var(--radius-lg, 12px)',
        border: '1px solid var(--atlas-border, #D2DFDA)',
        boxShadow: 'var(--shadow-card, 0 4px 12px rgba(0, 0, 0, 0.04))',
      }}
    >
      <div
        style={{
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          backgroundColor: 'var(--atlas-sky, #EDF6F8)',
          color: 'var(--atlas-primary, #16766D)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 18px',
        }}
        aria-hidden="true"
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>

      <h1
        className="text-page-title"
        style={{
          marginBottom: '10px',
        }}
      >
        404 — Page Not Found
      </h1>

      <p
        style={{
          fontSize: '14px',
          lineHeight: '1.5',
          color: 'var(--atlas-muted-strong, #5B7270)',
          marginBottom: '24px',
        }}
      >
        The page you are looking for doesn't exist, has been moved, or is temporarily unavailable.
      </p>

      <Link
        to="/"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '44px',
          padding: '0 22px',
          backgroundColor: 'var(--atlas-primary, #16766D)',
          color: '#FFFFFF',
          borderRadius: 'var(--radius-md, 10px)',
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
