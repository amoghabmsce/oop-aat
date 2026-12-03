import { useEffect, useState } from 'react';
import { authApi } from '../api/auth.js';
import { validateUsername } from '../../../shared/validators/username.js';

/**
 * Debounced (400ms) live availability hook for Campus Connect ID.
 */
export function useUsernameAvailability(value, { seedName = '', currentUsername = '' } = {}) {
  const [state, setState] = useState({
    status: 'idle', // idle | checking | available | taken | invalid | reserved | error
    message: '',
    suggestions: [],
    normalized: '',
  });

  useEffect(() => {
    const raw = String(value ?? '').trim();
    const normCurrent = String(currentUsername || '').trim().toLowerCase();

    if (!raw) {
      setState({ status: 'idle', message: '', suggestions: [], normalized: '' });
      return undefined;
    }

    const localCheck = validateUsername(raw);
    if (!localCheck.valid) {
      setState({
        status: localCheck.code === 'USERNAME_RESERVED' ? 'reserved' : 'invalid',
        message: localCheck.message,
        suggestions: [],
        normalized: localCheck.normalized,
      });
      return undefined;
    }

    if (normCurrent && localCheck.normalized === normCurrent) {
      setState({
        status: 'available',
        message: 'Current Campus Connect ID',
        suggestions: [],
        normalized: localCheck.normalized,
      });
      return undefined;
    }

    let cancelled = false;
    setState((prev) => ({
      ...prev,
      status: 'checking',
      message: 'Checking availability…',
      normalized: localCheck.normalized,
    }));

    const timer = window.setTimeout(async () => {
      try {
        const res = await authApi.checkUsernameAvailability(localCheck.normalized, seedName);
        if (cancelled) return;
        const data = res?.data || {};
        if (data.available) {
          setState({
            status: 'available',
            message: `@${localCheck.normalized} is available`,
            suggestions: [],
            normalized: localCheck.normalized,
          });
        } else {
          setState({
            status: data.reason === 'USERNAME_RESERVED' ? 'reserved' : 'taken',
            message: data.message || 'That Campus Connect ID is already taken.',
            suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
            normalized: localCheck.normalized,
          });
        }
      } catch {
        if (!cancelled) {
          setState({
            status: 'error',
            message: 'Unable to verify availability right now.',
            suggestions: [],
            normalized: localCheck.normalized,
          });
        }
      }
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [value, seedName, currentUsername]);

  return state;
}
