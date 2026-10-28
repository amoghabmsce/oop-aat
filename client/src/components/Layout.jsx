import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';

/**
 * Campus Atlas Layout Shell
 */
export default function Layout() {
  const location = useLocation();
  const isProfile = location.pathname.startsWith('/profile');

  return (
    <div
      className="atlas-app-layout"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#FAFBF5',
        color: '#174C49',
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      <Navbar />
      <div
        style={{
          display: 'flex',
          flex: 1,
          minHeight: 'calc(100vh - 72px)',
        }}
      >
        <Sidebar />
        <main
          style={{
            flex: 1,
            backgroundColor: '#FAFBF5',
            padding: isProfile ? '0' : '24px',
            minWidth: 0,
          }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
