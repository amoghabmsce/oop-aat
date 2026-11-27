import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import '../styles/tokens.css';
import '../styles/text-styles.css';

export default function LegalPage() {
  const location = useLocation();
  const isPrivacy = location.pathname.includes('privacy');
  const title = isPrivacy ? 'Privacy Policy' : 'Terms of Service';

  useEffect(() => {
    document.title = `${title} · Campus Connect`;
  }, [title]);

  return (
    <div
      style={{
        maxWidth: '780px',
        margin: '40px auto',
        padding: '32px 24px',
        backgroundColor: 'var(--atlas-surface, #FFFFFF)',
        borderRadius: 'var(--radius-lg, 12px)',
        border: '1px solid var(--atlas-border, #D2DFDA)',
      }}
    >
      <div style={{ marginBottom: '24px' }}>
        <Link
          to="/register"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            color: 'var(--atlas-primary, #16766D)',
            textDecoration: 'none',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          &larr; Back to Registration
        </Link>
      </div>

      <h1
        className="text-page-title"
        style={{
          marginBottom: '16px',
        }}
      >
        {title}
      </h1>

      <p
        style={{
          fontSize: '14px',
          lineHeight: '1.6',
          color: 'var(--atlas-muted-strong, #5B7270)',
          marginBottom: '20px',
        }}
      >
        Last updated: November 2026. Welcome to Campus Connect, the verified collaboration platform for university students and faculty.
      </p>

      {isPrivacy ? (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--atlas-text, #174C49)', marginBottom: '6px' }}>
              1. Information We Collect
            </h2>
            <p style={{ fontSize: '14px', lineHeight: '1.6', color: 'var(--atlas-muted-strong, #5B7270)' }}>
              Campus Connect collects campus directory identity details including your verified institutional email address, department, year of study, and project/skill listings that you publish.
            </p>
          </div>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--atlas-text, #174C49)', marginBottom: '6px' }}>
              2. Privacy & Data Visibility
            </h2>
            <p style={{ fontSize: '14px', lineHeight: '1.6', color: 'var(--atlas-muted-strong, #5B7270)' }}>
              Your personal contact details (such as personal phone numbers) are never shared publicly. Peer collaborators can only view profile headlines, academic affiliations, and public skill listings.
            </p>
          </div>
        </section>
      ) : (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--atlas-text, #174C49)', marginBottom: '6px' }}>
              1. Campus Code of Conduct
            </h2>
            <p style={{ fontSize: '14px', lineHeight: '1.6', color: 'var(--atlas-muted-strong, #5B7270)' }}>
              All interactions on Campus Connect must follow campus academic integrity standards. Harassment, unauthorized commercial advertising, and academic dishonesty are strictly prohibited.
            </p>
          </div>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--atlas-text, #174C49)', marginBottom: '6px' }}>
              2. Collaboration & Projects
            </h2>
            <p style={{ fontSize: '14px', lineHeight: '1.6', color: 'var(--atlas-muted-strong, #5B7270)' }}>
              Team requests and skill share sessions are student-led collaboration opportunities. Campus Connect facilitates discovery and communication between campus members.
            </p>
          </div>
        </section>
      )}

      <div style={{ marginTop: '32px', paddingTop: '20px', borderTop: '1px solid var(--atlas-border, #D2DFDA)' }}>
        <Link
          to="/register"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '44px',
            padding: '0 20px',
            backgroundColor: 'var(--atlas-primary, #16766D)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-md, 10px)',
            textDecoration: 'none',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          Return to Sign Up
        </Link>
      </div>
    </div>
  );
}
