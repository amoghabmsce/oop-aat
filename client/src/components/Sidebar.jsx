import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import { NAVIGATION, NavigationIcon } from '../constants/navigation.js';

export default function Sidebar({ actingStudent, mobileOpen = false, onCloseMobile }) {
  const studentName = actingStudent?.full_name || 'Select Student';
  const studentSubtitle = actingStudent
    ? `${actingStudent.year_of_study} · ${actingStudent.department_name || 'Campus'}`
    : 'Acting as mode';

  return (
    <>
      {mobileOpen && (
        <div className="stitch-sidebar-backdrop" aria-hidden="true" onClick={onCloseMobile} />
      )}

      <aside
        className={`stitch-sidebar${mobileOpen ? ' is-mobile-open' : ''}`}
        aria-label="Main Navigation"
      >
        <div className="stitch-sidebar-top">
          <div className="stitch-sidebar-brand">
            <Link
              to="/"
              className="stitch-sidebar-logo"
              aria-label="Campus Connect home"
              onClick={onCloseMobile}
            >
              <span className="stitch-sidebar-logo-icon" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  width="24"
                  height="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </span>
              <span className="text-wordmark stitch-brand-title">Campus Connect</span>
            </Link>

            <button
              type="button"
              className="stitch-sidebar-close-btn"
              aria-label="Close navigation"
              onClick={onCloseMobile}
            >
              <NavigationIcon name="close" size={20} />
            </button>
          </div>

          <div className="stitch-profile-capsule" aria-label={`Acting as ${studentName}`}>
            <Avatar name={studentName} className="stitch-capsule-avatar" />
            <div className="stitch-capsule-info">
              <span className="stitch-capsule-name">{studentName}</span>
              <span className="stitch-capsule-role">{studentSubtitle}</span>
            </div>
          </div>

          <nav className="stitch-sidebar-nav" aria-label="Primary Navigation">
            {NAVIGATION.primary.map((item) => (
              <NavLink
                key={item.id}
                to={item.path}
                end={item.path === '/'}
                title={item.label}
                aria-label={item.label}
                className={({ isActive }) => `stitch-nav-item${isActive ? ' is-active' : ''}`}
                onClick={onCloseMobile}
              >
                <NavigationIcon name={item.icon} size={20} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>
    </>
  );
}
