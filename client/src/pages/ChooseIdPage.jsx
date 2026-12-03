import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { profileApi } from '../api/profileApi.js';
import { useUsernameAvailability } from '../hooks/useUsernameAvailability.js';
import CampusConnectIdField from '../components/CampusConnectIdField.jsx';
import '../styles/identity.css';

export default function ChooseIdPage() {
  const { user, isAuthenticated, loading, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const availability = useUsernameAvailability(username, {
    seedName: user?.name || user?.fullName || '',
  });

  useEffect(() => {
    document.title = 'Choose your Campus Connect ID · Campus Connect';
  }, []);

  if (loading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.username) {
    return <Navigate to={location.state?.from?.pathname || '/'} replace />;
  }

  const canSubmit =
    !submitting &&
    availability.status === 'available' &&
    Boolean(availability.normalized);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError('');
    try {
      const updated = await profileApi.updateUsername(availability.normalized);
      setUser((prev) => (prev ? { ...prev, username: updated.username } : prev));
      const target = location.state?.from?.pathname || '/';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err?.details?.message || err?.message || 'Could not save Campus Connect ID.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="choose-id-shell">
      <main className="choose-id-card">
        <div className="choose-id-brand" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
            <path d="M6 12v5c3 3 9 3 12 0v-5" />
          </svg>
          <span className="text-wordmark">Campus Connect</span>
        </div>

        <h1 className="text-page-title choose-id-title">Choose your Campus Connect ID</h1>
        <p className="choose-id-desc">
          Choose a unique username so classmates, project leads, and teammates can easily discover and mention you across campus.
        </p>

        <form onSubmit={handleSubmit} className="choose-id-form" noValidate>
          <CampusConnectIdField
            id="choose-campus-id"
            required
            value={username}
            onChange={(val) => {
              setUsername(val);
              if (error) setError('');
            }}
            availability={availability}
            disabled={submitting}
            error={error}
            helperText="3-20 characters: lowercase letters, numbers, underscores and periods."
          />

          <button
            type="submit"
            className="choose-id-submit"
            disabled={!canSubmit}
          >
            {submitting ? 'Saving…' : 'Save ID'}
          </button>
        </form>

        <p className="choose-id-footnote">
          You can change your ID once every 30 days.
        </p>
      </main>
    </div>
  );
}
