import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';
import BottomTabBar from './BottomTabBar.jsx';
import Toast from './Toast.jsx';
import { useHealth } from '../hooks/useHealth.js';
import { useActingAs } from '../context/ActingAsContext.jsx';
import { useStudentsBootstrap } from '../hooks/useStudentsBootstrap.js';
import '../styles/tokens.css';
import '../styles/dashboard.css';

export default function Layout() {
  useStudentsBootstrap();
  const { health, loading, refetch } = useHealth();
  const { actingStudent } = useActingAs();
  const isOffline = !loading && !health;
  const [mobileSidebarOpen, setMobileSidebarOpen] = React.useState(false);
  const [toastMessage, setToastMessage] = React.useState('');

  return (
    <div className="stitch-layout-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <Sidebar
        actingStudent={actingStudent}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="stitch-workspace-frame">
        <Navbar onToggleMobileSidebar={() => setMobileSidebarOpen((open) => !open)} />

        <main className="stitch-main-content" id="main-content" tabIndex="-1">
          {isOffline && (
            <div className="offline-banner" role="status">
              <span>Database API is currently unavailable.</span>
              <button type="button" onClick={refetch}>
                Retry
              </button>
            </div>
          )}
          <Outlet context={{ showToast: setToastMessage }} />
          <Toast message={toastMessage} onClose={() => setToastMessage('')} />
        </main>
      </div>

      <BottomTabBar />
    </div>
  );
}
