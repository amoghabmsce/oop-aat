import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import NotificationBell from './notifications/NotificationBell.jsx';
import NotificationDropdown from './notifications/NotificationDropdown.jsx';
import './notifications/notifications.css';

export default function Navbar({
  user,
  isAuthenticated = false,
  unreadCount = 0,
  onOpenNotifications,
  notificationProps = null,
  copilotOpen = false,
  onToggleCopilot,
  copilotTriggerRef,
  onToggleMobileSidebar,
}) {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname === '/search') {
      setQuery(searchParams.get('q') || '');
    } else {
      setQuery('');
    }
  }, [location.pathname, searchParams]);

  const submitSearch = (event) => {
    event.preventDefault();
    const search = query.trim();
    if (search) {
      navigate(`/search?q=${encodeURIComponent(search)}`);
    } else {
      navigate('/search');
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
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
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
          {query && (
            <button
              type="button"
              className="stitch-search-clear"
              aria-label="Clear search"
              onClick={() => {
                setQuery('');
                if (location.pathname === '/search') navigate('/search');
              }}
            >
              ✕
            </button>
          )}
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
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z" />
              <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z" />
            </svg>
            <span className="stitch-copilot-label">Campus Copilot</span>
          </button>

          {/* Notifications Bell + Dropdown */}
          <div className="cc-notif-anchor">
            {notificationProps ? (
              <>
                <NotificationBell
                  unreadCount={notificationProps.unreadCount}
                  open={notificationProps.open}
                  onToggle={notificationProps.onToggle}
                  buttonRef={notificationProps.triggerRef}
                />
                <NotificationDropdown
                  open={notificationProps.open}
                  items={notificationProps.items}
                  loading={notificationProps.loading}
                  error={notificationProps.error}
                  unreadCount={notificationProps.unreadCount}
                  onClose={notificationProps.onClose}
                  onRetry={notificationProps.onRetry}
                  onMarkAllRead={notificationProps.onMarkAllRead}
                  onSelectItem={notificationProps.onSelectItem}
                  onSeeAll={notificationProps.onSeeAll}
                  triggerRef={notificationProps.triggerRef}
                />
              </>
            ) : (
              <NotificationBell
                unreadCount={unreadCount}
                open={false}
                onToggle={onOpenNotifications || (() => navigate('/notifications'))}
              />
            )}
          </div>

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
            <Link to="/login" className="stitch-signin-btn" aria-label="Sign in">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
