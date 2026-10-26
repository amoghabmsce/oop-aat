import React from 'react';
import { NavLink } from 'react-router-dom';

/**
 * Functional skeleton navbar
 */
export default function Navbar() {
  return (
    <header className="skeleton-navbar">
      <NavLink to="/" className="skeleton-nav-brand">
        Campus Connect
      </NavLink>

      <nav>
        <ul className="skeleton-nav-links">
          <li>
            <NavLink to="/" end>
              Home Feed
            </NavLink>
          </li>
          <li>
            <NavLink to="/skills">Skill Share</NavLink>
          </li>
          <li>
            <NavLink to="/hackathon">Hackathon Finder</NavLink>
          </li>
          <li>
            <NavLink to="/profile">Profile</NavLink>
          </li>
          <li>
            <NavLink to="/login">Login</NavLink>
          </li>
        </ul>
      </nav>
    </header>
  );
}
