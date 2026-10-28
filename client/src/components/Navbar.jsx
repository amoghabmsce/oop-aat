import React, { useState } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handlePostClick = () => {
    const composer = document.querySelector('.composer-card textarea');
    if (composer) {
      composer.focus();
      composer.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      navigate('/');
    }
  };

  return (
    <header className="site-header" id="header">
      <div className="nav-wrap">
        <Link className="logo" to="/" aria-label="Campus Connect dashboard">
          <span className="logo-mark">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="m4 11 12-7 12 7-12 7Z" />
              <path d="M8 14v8.5L16 28l8-5.5V14" />
              <path d="M28 11v9" />
            </svg>
          </span>
          <span>Campus Connect</span>
        </Link>

        <nav
          className={menuOpen ? 'main-nav open' : 'main-nav'}
          aria-label="Main navigation"
        >
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? 'active' : '')}
            onClick={() => setMenuOpen(false)}
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/skills"
            className={({ isActive }) => (isActive ? 'active' : '')}
            onClick={() => setMenuOpen(false)}
          >
            Skill Share
          </NavLink>
          <NavLink
            to="/hackathon"
            className={({ isActive }) => (isActive ? 'active' : '')}
            onClick={() => setMenuOpen(false)}
          >
            Find Teammates
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) => (isActive ? 'active' : '')}
              onClick={() => setMenuOpen(false)}
            >
              Admin
            </NavLink>
          )}
        </nav>

        <div className="header-actions">
          <label className="search-box">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <span className="sr-only">Search dashboard</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search classes, skills..."
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            )}
          </label>

          <button
            type="button"
            className="post-requirement"
            onClick={handlePostClick}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>Post requirement</span>
          </button>

          <div className="notification-wrap">
            <button
              type="button"
              className="icon-button"
              aria-label="Notifications"
              aria-expanded={notificationsOpen}
              onClick={() => setNotificationsOpen((prev) => !prev)}
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                <path d="M10 21h4" />
              </svg>
              <i />
            </button>
            {notificationsOpen && (
              <div className="notification-popover" role="dialog" aria-label="Notifications popover">
                <strong>Notifications</strong>
                <p>Ethan Wu viewed your skill profile.</p>
                <p>Team request for "XR Navigation Project" received an update.</p>
                <p>Upcoming session begins today at 4:00 PM.</p>
              </div>
            )}
          </div>

          {isAuthenticated ? (
            <Link
              to="/profile"
              className="profile-button"
              aria-label="Open profile"
              title={`${user?.name || 'User'} (${user?.department || 'Student'})`}
            >
              <img
                src={
                  user?.avatar ||
                  'https://images.unsplash.com/photo-1609371497456-3a55a205d5eb?auto=format&fit=crop&w=160&h=160&q=85'
                }
                alt={user?.name || 'Profile Avatar'}
              />
            </Link>
          ) : (
            <Link
              to="/login"
              className="profile-button"
              aria-label="Sign in"
              title="Sign in"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#103f3b"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
              </svg>
            </Link>
          )}

          <button
            type="button"
            className="menu-button"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {menuOpen ? (
                <path d="m6 6 12 12M18 6 6 18" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
