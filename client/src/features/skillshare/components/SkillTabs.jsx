import React from 'react';
import { NavLink } from 'react-router-dom';
import { usePendingCount } from '../hooks.js';

export default function SkillTabs() {
  const { count } = usePendingCount();

  return (
    <nav className="skill-tabs-nav" aria-label="Skill Share views">
      <NavLink
        to="/skills"
        end
        className={({ isActive }) => `skill-tab-link${isActive ? ' is-active' : ''}`}
      >
        Explore
      </NavLink>
      <NavLink
        to="/skills/mine"
        className={({ isActive }) => `skill-tab-link${isActive ? ' is-active' : ''}`}
      >
        <span>My Skill Share</span>
        {count > 0 && (
          <span
            className="skill-tab-badge"
            aria-label={`${count} incoming pending requests`}
          >
            {count}
          </span>
        )}
      </NavLink>
    </nav>
  );
}
