import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';

/**
 * Functional App Layout Shell
 * Outlines the main regions (Navbar, Sidebar, Main Outlet) without cosmetic styles.
 */
export default function Layout() {
  return (
    <div className="skeleton-app">
      <Navbar />
      <div className="skeleton-body">
        <Sidebar />
        <main className="skeleton-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
