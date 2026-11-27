import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Avatar from './Avatar.jsx';

export default function Navbar({
  user,
  isAuthenticated = false,
  unreadCount = 0,
  onOpenNotifications,
  copilotOpen = false,
  onToggleCopilot,
  copilotTriggerRef,
  onToggleMobileSidebar,
}) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const submitSearch = (event) => {
    event.preventDefault();
    const search = query.trim();
    if (search) {
      navigate(`/search?q=${encodeURIComponent(search)}`);
    }
  };

  const userName = user?.fullName || user?.name || 'Campus Student';

  return (
    <header className="stitch-navbar" id="site-header">
      <div className="stitch-navbar-inner">
        {/* Mobile Sidebar Hamburger Toggle */}
        <button
          type="button"
          className="stitch-navbar-menu-btn"
          aria-label="Open navigation menu"
          onClick={onToggleMobileSidebar}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {/* Search Bar */}
        <form className="stitch-navbar-search" role="search" onSubmit={submitSearch}>
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="stitch-search-icon"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search people, skills, teams..."
            aria-label="Search people, skills, and teams"
          />
        </form>

        {/* Right Side Actions */}
        <div className="stitch-navbar-actions">
          {/* Campus Copilot Button */}
          <button
            ref={copilotTriggerRef}
            type="button"
            className="stitch-copilot-btn"
            aria-label="Open Campus Copilot"
            aria-expanded={copilotOpen}
            aria-controls="campus-copilot-panel"
            onClick={onToggleCopilot}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z" />
              <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z" />
            </svg>
            <span className="stitch-copilot-label">Campus Copilot</span>
          </button>

          {/* Notifications Button */}
          <button
            type="button"
            className="stitch-notify-btn"
            aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
            onClick={onOpenNotifications || (() => navigate('/notifications'))}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
            </svg>
            {unreadCount > 0 && (
              <span className="stitch-notify-badge" aria-hidden="true">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {/* User Profile Avatar */}
          {isAuthenticated ? (
            <Link
              to="/profile"
              className="stitch-avatar-link"
              aria-label={`View profile: ${userName}`}
              title={userName}
            >
              <Avatar
                src={user?.avatar || user?.avatarUrl}
                name={userName}
                className="stitch-header-avatar"
              />
            </Link>
          ) : (
            <Link
              to="/login"
              className="stitch-signin-btn"
              aria-label="Sign in"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
