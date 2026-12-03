import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import {
  NAVIGATION,
  NavigationIcon,
  isNavigationEnabled,
} from '../constants/navigation.js';

export function ProfileSection({ user, className = '', onClick }) {
  const userName = user?.fullName || user?.name || 'Campus Member';
  const userRole = user?.role ? (user.role.charAt(0).toUpperCase() + user.role.slice(1)) : 'Student';
  const userSubtitle = `${userRole} · ${user?.department || 'Member'}`;

  return (
    <Link
      to="/profile"
      className={`stitch-profile-capsule ${className}`.trim()}
      aria-label={`View your profile, ${userName}`}
      onClick={onClick}
    >
      <Avatar
        src={user?.avatar || user?.avatarUrl}
        name={userName}
        className="stitch-capsule-avatar"
      />
      <div className="stitch-capsule-info">
        <span className="stitch-capsule-name">{userName}</span>
        <span className="stitch-capsule-role">{userSubtitle}</span>
      </div>
    </Link>
  );
}

export default function Sidebar({
  user,
  isAuthenticated = false,
  mobileOpen = false,
  onCloseMobile,
  onSignOut,
}) {
  const userName = user?.fullName || user?.name || 'Campus Member';
  const userRole = user?.role ? (user.role.charAt(0).toUpperCase() + user.role.slice(1)) : 'Student';
  const userSubtitle = `${userRole} · ${user?.department || 'Member'}`;

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          className="stitch-sidebar-backdrop"
          aria-hidden="true"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`stitch-sidebar${mobileOpen ? ' is-mobile-open' : ''}`}
        aria-label="Main Navigation"
      >
        <div className="stitch-sidebar-top">
          {/* Brand Wordmark & Logo */}
          <div className="stitch-sidebar-brand">
            <Link to="/" className="stitch-sidebar-logo" aria-label="Campus Connect home" onClick={onCloseMobile}>
              <span className="stitch-sidebar-logo-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </span>
              <span className="text-wordmark stitch-brand-title">Campus Connect</span>
            </Link>

            {/* Mobile close button */}
            <button
              type="button"
              className="stitch-sidebar-close-btn"
              aria-label="Close navigation"
              onClick={onCloseMobile}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          {/* User Profile Capsule Card */}
          {isAuthenticated ? (
            <ProfileSection user={user} onClick={onCloseMobile} />
          ) : (
            <Link
              to="/login"
              className="stitch-profile-capsule stitch-capsule-guest"
              aria-label="Sign in to your campus account"
              onClick={onCloseMobile}
            >
              <div className="stitch-guest-avatar" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <div className="stitch-capsule-info">
                <span className="stitch-capsule-name">Campus Guest</span>
                <span className="stitch-capsule-role">Sign in to connect</span>
              </div>
            </Link>
          )}

          {/* Main Navigation Links (config-driven) */}
          <nav className="stitch-sidebar-nav" aria-label="Primary Navigation">
            {NAVIGATION.primary
              .filter((item) => isNavigationEnabled(item.flag))
              .map((item) => (
                <NavLink
                  key={item.id}
                  to={item.path}
                  end={item.path === '/'}
                  title={item.label}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    `stitch-nav-item${isActive ? ' is-active' : ''}`
                  }
                  onClick={onCloseMobile}
                >
                  <NavigationIcon name={item.icon} size={20} />
                  <span>{item.label}</span>
                </NavLink>
              ))}

            {NAVIGATION.admin
              .filter(
                (item) =>
                  isNavigationEnabled(item.flag) &&
                  (!item.roles || item.roles.includes(user?.role))
              )
              .map((item) => (
                <NavLink
                  key={item.id}
                  to={item.path}
                  title={item.label}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    `stitch-nav-item${isActive ? ' is-active' : ''}`
                  }
                  onClick={onCloseMobile}
                >
                  <NavigationIcon name={item.icon} size={20} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
          </nav>
        </div>

        {/* Bottom Section */}
        <div className="stitch-sidebar-bottom">
          <NavLink
            to="/profile/edit"
            className={({ isActive }) => `stitch-nav-item${isActive ? ' is-active' : ''}`}
            onClick={onCloseMobile}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <span>Settings</span>
          </NavLink>

          {isAuthenticated && (
            <button
              type="button"
              className="stitch-nav-item stitch-signout-btn"
              onClick={() => {
                if (onCloseMobile) onCloseMobile();
                if (onSignOut) onSignOut();
              }}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Log out</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
