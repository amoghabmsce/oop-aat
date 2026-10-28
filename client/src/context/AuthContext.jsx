import React, { createContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/auth.js';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check current session on mount via /api/auth/me
  const checkAuth = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await authApi.getMe();
      if (res?.success && res?.data?.user) {
        setUser(res.data.user);
      } else {
        setUser(null);
      }
    } catch (err) {
      // If access token expired, try refreshing
      if (err.code === 'AUTH_TOKEN_EXPIRED') {
        try {
          const refreshRes = await authApi.refreshToken();
          if (refreshRes?.success && refreshRes?.data?.user) {
            setUser(refreshRes.data.user);
            return;
          }
        } catch (refreshErr) {
          // Refresh failed or revoked
          setUser(null);
        }
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Login handler
  const login = async (credentials) => {
    setError(null);
    try {
      const res = await authApi.login(credentials);
      if (res?.success && res?.data?.user) {
        setUser(res.data.user);
        return res.data.user;
      }
      throw new Error('Login failed');
    } catch (err) {
      setError(err.message || 'Failed to sign in');
      throw err;
    }
  };

  // Register handler
  const register = async (userData) => {
    setError(null);
    try {
      const res = await authApi.register(userData);
      if (res?.success && res?.data?.user) {
        setUser(res.data.user);
        return res.data.user;
      }
      throw new Error('Registration failed');
    } catch (err) {
      setError(err.message || 'Failed to register account');
      throw err;
    }
  };

  // Google OAuth callback processor
  const handleGoogleCallback = async (code, state) => {
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.handleGoogleCallback(code, state);
      if (res?.success && res?.data?.user) {
        setUser(res.data.user);
        return res.data.user;
      }
      throw new Error('Google authentication failed');
    } catch (err) {
      setError(err.message || 'Failed to authenticate with Google');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      await authApi.logout();
    } catch (err) {
      console.warn('Logout network error:', err);
    } finally {
      setUser(null);
    }
  };

  const value = {
    user,
    isAuthenticated: !!user,
    loading,
    isLoading: loading, // Contract requirement
    error,
    login,
    register,
    logout,
    signInWithGoogle: authApi.signInWithGoogle,
    handleGoogleCallback,
    checkAuth,
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
