import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import '../styles/tokens.css';
import '../styles/dashboard.css';

/**
 * Campus Atlas Layout Shell
 */
export default function Layout() {
  const location = useLocation();
  const isProfile = location.pathname.startsWith('/profile');

  return (
    <div className="dashboard-shell">
      <Navbar />
      <main className={isProfile ? 'profile-wrap' : 'dashboard-wrap'}>
        <Outlet />
      </main>
    </div>
  );
}
