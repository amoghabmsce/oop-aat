import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import HistoryArrows from './HistoryArrows.jsx';

/**
 * Campus Atlas Navbar
 * Desktop 1440: Logo, SearchBar, bell with UnreadBadge, Avatar menu, PWA HistoryArrows
 */
export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isPWA = window.matchMedia('(display-mode: standalone)').matches;

  return (
    <header
      className="atlas-navbar"
      style={{
        height: '72px',
        padding: '0 28px',
        backgroundColor: '#FFFFFF',
        borderBottom: '1px solid #D2DFDA',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}
    >
      {/* Left: Brand Logo & optional PWA HistoryArrows */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <NavLink
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            textDecoration: 'none',
            color: '#174C49',
          }}
        >
          <span
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: '#16766D',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              boxShadow: '0 2px 4px rgba(22, 118, 109, 0.25)',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="m4 11 12-7 12 7-12 7Z" />
              <path d="M8 14v8.5L16 28l8-5.5V14" />
              <path d="M28 11v9" />
            </svg>
          </span>
          <span
            style={{
              fontFamily: "'Lora', Georgia, serif",
              fontSize: '18px',
              fontWeight: 700,
              letterSpacing: '-0.02em',
            }}
          >
            Campus Connect
          </span>
        </NavLink>

        {isPWA && <HistoryArrows />}
      </div>

      {/* Center: SearchBar with shortcut */}
      <div
        style={{
          width: '380px',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <span
          style={{
            position: 'absolute',
            left: '12px',
            color: '#7A9692',
            pointerEvents: 'none',
            display: 'flex',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
        </span>
        <input
          type="text"
          placeholder="Search students, skills, events..."
          style={{
            width: '100%',
            height: '40px',
            paddingLeft: '38px',
            paddingRight: '48px',
            borderRadius: '10px',
            backgroundColor: '#FAFBF5',
            border: '1px solid #D2DFDA',
            fontSize: '13px',
            color: '#174C49',
            outline: 'none',
          }}
          onFocus={(e) => {
            e.target.style.backgroundColor = '#FFFFFF';
            e.target.style.borderColor = '#16766D';
          }}
          onBlur={(e) => {
            e.target.style.backgroundColor = '#FAFBF5';
            e.target.style.borderColor = '#D2DFDA';
          }}
        />
        <span
          style={{
            position: 'absolute',
            right: '10px',
            padding: '2px 6px',
            borderRadius: '4px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #D2DFDA',
            fontSize: '11px',
            color: '#5B7270',
            fontFamily: 'monospace',
            pointerEvents: 'none',
          }}
        >
          ⌘K
        </span>
      </div>

      {/* Right Navigation Links & Avatar */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <ul
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            listStyle: 'none',
            margin: 0,
            padding: 0,
          }}
        >
          <li>
            <NavLink
              to="/"
              end
              style={({ isActive }) => ({
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? '#16766D' : '#5B7270',
                padding: '6px 10px',
                borderRadius: '8px',
                backgroundColor: isActive ? '#EAF5ED' : 'transparent',
              })}
            >
              Feed
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/skills"
              style={({ isActive }) => ({
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? '#16766D' : '#5B7270',
                padding: '6px 10px',
                borderRadius: '8px',
                backgroundColor: isActive ? '#EAF5ED' : 'transparent',
              })}
            >
              Skills
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/hackathon"
              style={({ isActive }) => ({
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? '#16766D' : '#5B7270',
                padding: '6px 10px',
                borderRadius: '8px',
                backgroundColor: isActive ? '#EAF5ED' : 'transparent',
              })}
            >
              Events
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/profile"
              style={({ isActive }) => ({
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? '#16766D' : '#5B7270',
                padding: '6px 10px',
                borderRadius: '8px',
                backgroundColor: isActive ? '#EAF5ED' : 'transparent',
              })}
            >
              Profile
            </NavLink>
          </li>
          {user?.role === 'admin' && (
            <li>
              <NavLink
                to="/admin"
                style={({ isActive }) => ({
                  textDecoration: 'none',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#16766D',
                  padding: '6px 10px',
                  borderRadius: '8px',
                  backgroundColor: isActive ? '#E3F1E7' : 'transparent',
                })}
              >
                Admin
              </NavLink>
            </li>
          )}
        </ul>

        {/* Bell with UnreadBadge */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            aria-label="Notifications (3 unread)"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'transparent',
              border: 'none',
              color: '#174C49',
              cursor: 'pointer',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </button>
          <span
            style={{
              position: 'absolute',
              top: '6px',
              right: '6px',
              width: '18px',
              height: '18px',
              borderRadius: '50%',
              backgroundColor: '#DC2626',
              color: '#FFFFFF',
              fontSize: '10px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid #FFFFFF',
            }}
          >
            3
          </span>
        </div>

        <div style={{ width: '1px', height: '24px', backgroundColor: '#D2DFDA' }} />

        {/* User Avatar Menu / Sign In */}
        {isAuthenticated ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <NavLink
              to="/profile"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                textDecoration: 'none',
                color: '#174C49',
              }}
            >
              <img
                src={
                  user?.avatar ||
                  'https://images.unsplash.com/photo-1759852692971-a2abc6799cbd?crop=faces&fit=crop&w=120&h=120&q=85'
                }
                alt={user?.name || 'Maya Patel'}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid #16766D',
                }}
              />
              <span style={{ fontSize: '13px', fontWeight: 600 }}>
                {user?.name || 'Maya Patel'}
              </span>
            </NavLink>

            <button
              type="button"
              onClick={handleLogout}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                border: '1px solid #D2DFDA',
                backgroundColor: 'transparent',
                color: '#5B7270',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              Sign Out
            </button>
          </div>
        ) : (
          <NavLink
            to="/login"
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              backgroundColor: '#16766D',
              color: '#FFFFFF',
              textDecoration: 'none',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            Sign In
          </NavLink>
        )}
      </nav>
    </header>
  );
}
