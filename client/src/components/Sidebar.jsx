import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  NAVIGATION,
  NavigationIcon,
  isNavigationEnabled,
} from '../constants/navigation.js';
import Avatar from './Avatar.jsx';
import UserMenu from './UserMenu.jsx';

function NavigationLink({ item, collapsed }) {
  if (!isNavigationEnabled(item.flag)) return null;

  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      aria-label={item.label}
      title={collapsed ? item.label : undefined}
      data-label={item.label}
      className={({ isActive }) => `atlas-nav-link${isActive ? ' is-active' : ''}`}
    >
      <NavigationIcon name={item.icon} />
      <span>{item.label}</span>
    </NavLink>
  );
}

export function ProfileSection({ user, collapsed = false, className = '' }) {
  if (!user) return null;
  const name = user.fullName || user.name || 'Campus member';
  const role = user.role || 'student';
  const roleLabel = role.charAt(0).toUpperCase() + role.slice(1);

  return (
    <Link
      to="/profile"
      className={`atlas-profile-section${collapsed ? ' is-collapsed' : ''} ${className}`.trim()}
      aria-label={`Your profile: ${name}, ${roleLabel}`}
      title={collapsed ? `Your profile: ${name}, ${roleLabel}` : undefined}
      data-label={collapsed ? `Your profile: ${name}, ${roleLabel}` : undefined}
    >
      <Avatar
        src={user.avatarUrl || user.avatar}
        name={name}
        className="atlas-sidebar-avatar"
      />
      <span className="atlas-sidebar-identity-copy">
        <strong>{name}</strong>
        <small>{roleLabel}</small>
      </span>
    </Link>
  );
}

export default function Sidebar({ user, collapsed, onToggleCollapse, onSignOut }) {
  return (
    <aside className={`atlas-sidebar${collapsed ? ' is-collapsed' : ''}`}>
      <div className="atlas-sidebar-top">
        <div className="atlas-sidebar-brand">
          <Link to="/" className="atlas-sidebar-logo" aria-label="Campus Connect home">
            <span className="logo-mark">
              <NavigationIcon name="home" size={20} />
            </span>
            <span>Campus Connect</span>
          </Link>
          <button
            type="button"
            className="atlas-sidebar-toggle"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={onToggleCollapse}
          >
            <NavigationIcon name={collapsed ? 'expand' : 'collapse'} size={32} />
          </button>
        </div>

        <ProfileSection user={user} collapsed={collapsed} />

        <nav className="atlas-nav" aria-label="Main">
          <section className="atlas-nav-group">
            {NAVIGATION.primary.map((item) => (
              <NavigationLink key={item.id} item={item} collapsed={collapsed} />
            ))}
          </section>
          {user?.role === 'admin' && (
            <section className="atlas-nav-group atlas-admin-nav" aria-label="Admin">
              <span className="atlas-nav-heading">Admin</span>
              {NAVIGATION.admin.map((item) => (
                <NavigationLink key={item.id} item={item} collapsed={collapsed} />
              ))}
            </section>
          )}
        </nav>
      </div>

      <div className="atlas-sidebar-bottom">
        <UserMenu collapsed={collapsed} onSignOut={onSignOut} />
      </div>
    </aside>
  );
}
