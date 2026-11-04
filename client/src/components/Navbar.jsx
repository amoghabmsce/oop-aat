import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { NavigationIcon } from '../constants/navigation.js';

export default function Navbar({
  onOpenSearch,
  onOpenNotifications,
  copilotOpen,
  onToggleCopilot,
  copilotTriggerRef,
}) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const submitSearch = (event) => {
    event.preventDefault();
    const search = query.trim();
    if (search) navigate(`/search?q=${encodeURIComponent(search)}`);
  };

  return (
    <header className="site-header atlas-mobile-header" id="header">
      <div className="atlas-mobile-header-inner">
        <Link className="logo" to="/" aria-label="Campus Connect home">
          <span className="logo-mark">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="m4 11 12-7 12 7-12 7Z" />
              <path d="M8 14v8.5L16 28l8-5.5V14" />
              <path d="M28 11v9" />
            </svg>
          </span>
          <span>Campus Connect</span>
        </Link>
        <form className="topbar-search" role="search" onSubmit={submitSearch}>
          <NavigationIcon name="search" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search people, skills, teams..."
            aria-label="Search people, skills, and teams"
          />
          <button type="submit">Search</button>
        </form>
        <nav className="atlas-mobile-header-actions" aria-label="Quick actions">
          <button
            type="button"
            className="topbar-search-mobile"
            aria-label="Search"
            onClick={onOpenSearch}
          >
            <NavigationIcon name="search" />
          </button>
          <button type="button" aria-label="Notifications" onClick={onOpenNotifications}>
            <NavigationIcon name="bell" />
          </button>
          <button
            ref={copilotTriggerRef}
            type="button"
            className="topbar-copilot"
            aria-label="Open Campus Copilot"
            aria-expanded={copilotOpen}
            aria-controls="campus-copilot-panel"
            onClick={onToggleCopilot}
          >
            <NavigationIcon name="sparkles" />
            <span>Copilot</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
