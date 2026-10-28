import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

/**
 * Logic-driven Google OAuth 2.0 PKCE Callback Route (/auth/google/callback)
 * Validates callback parameters, exchanges authorization code,
 * establishes session, and redirects to Home (or back to /login on failure).
 */
export default function GoogleCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { handleGoogleCallback } = useAuth();
  const [statusMessage, setStatusMessage] = useState('Verifying Google credentials...');

  useEffect(() => {
    let isMounted = true;

    const processAuth = async () => {
      const code = searchParams.get('code');
      const state = searchParams.get('state');
      const error = searchParams.get('error');

      // Check for user cancellation at Google consent screen
      if (error) {
        const errorMsg =
          error === 'access_denied'
            ? 'Sign in was cancelled.'
            : 'Google authorization failed.';
        navigate(
          `/login?error=AUTH_USER_CANCELLED&message=${encodeURIComponent(errorMsg)}`,
          {
            replace: true,
          }
        );
        return;
      }

      // Check for missing parameters
      if (!code || !state) {
        navigate(
          `/login?error=AUTH_INVALID_STATE&message=${encodeURIComponent('Missing authorization parameters.')}`,
          { replace: true }
        );
        return;
      }

      try {
        if (isMounted) setStatusMessage('Establishing campus session...');
        await handleGoogleCallback(code, state);
        if (isMounted) {
          navigate('/', { replace: true });
        }
      } catch (err) {
        const errorCode = err.code || 'AUTH_SERVER_ERROR';
        const errorMsg = err.message || 'Authentication failed. Please try again.';
        navigate(
          `/login?error=${encodeURIComponent(errorCode)}&message=${encodeURIComponent(errorMsg)}`,
          { replace: true }
        );
      }
    };

    processAuth();

    return () => {
      isMounted = false;
    };
  }, [searchParams, handleGoogleCallback, navigate]);

  return (
    <div
      style={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--space-8)',
        fontFamily: 'var(--font-family-base)',
      }}
    >
      <div
        className="skeleton-card"
        style={{
          maxWidth: '440px',
          width: '100%',
          textAlign: 'center',
          padding: 'var(--space-6)',
        }}
      >
        <div
          style={{
            fontSize: 'var(--font-size-lg)',
            fontWeight: 'var(--font-weight-semibold)',
            marginBottom: 'var(--space-2)',
            color: 'var(--color-primary)',
          }}
        >
          Campus Connect Authentication
        </div>
        <p
          style={{
            color: 'var(--color-text-secondary)',
            fontSize: 'var(--font-size-sm)',
            margin: 'var(--space-2) 0',
          }}
        >
          {statusMessage}
        </p>
        <div
          style={{
            fontSize: 'var(--font-size-xs)',
            color: 'var(--color-text-muted)',
            marginTop: 'var(--space-4)',
          }}
        >
          Please wait while your campus credentials and domain are verified.
        </div>
      </div>
    </div>
  );
}
