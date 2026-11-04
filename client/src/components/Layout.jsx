import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';
import BottomTabBar from './BottomTabBar.jsx';
import CopilotWidget from './CopilotWidget.jsx';
import NoticeStrip from './NoticeStrip.jsx';
import PostRequirementModal from './PostRequirementModal.jsx';
import Toast from './Toast.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useHealth } from '../hooks/useHealth.js';
import { feedService } from '../services/feed.js';
import '../styles/tokens.css';
import '../styles/dashboard.css';

export default function Layout() {
  const { health, loading, refetch } = useHealth();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const isOffline = !loading && !health;
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(() => {
    try {
      const saved = window.localStorage.getItem('campus-connect-sidebar-collapsed');
      return saved === null
        ? window.matchMedia('(max-width: 1279px)').matches
        : saved === 'true';
    } catch {
      return window.matchMedia('(max-width: 1279px)').matches;
    }
  });
  const [postModalOpen, setPostModalOpen] = React.useState(false);
  const [copilotOpen, setCopilotOpen] = React.useState(false);
  const [toastMessage, setToastMessage] = React.useState('');
  const [feedRevision, setFeedRevision] = React.useState(0);
  const copilotTriggerRef = React.useRef(null);

  const toggleSidebar = () => {
    setSidebarCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem('campus-connect-sidebar-collapsed', String(next));
      } catch {
        // Keep the current preference for this page session when storage is blocked.
      }
      return next;
    });
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleCreatePost = async (post) => {
    const createdPost = await feedService.create(post);
    setFeedRevision((revision) => revision + 1);
    setToastMessage('Requirement posted');
    return createdPost;
  };

  return (
    <div className="dashboard-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div
        className={`app-shell-content${sidebarCollapsed ? ' sidebar-is-collapsed' : ''}`}
      >
        <Sidebar
          user={user}
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebar}
          onSignOut={handleSignOut}
        />
        <div className="app-shell-workspace">
          <Navbar
            onOpenSearch={() => navigate('/search')}
            onOpenNotifications={() => navigate('/notifications')}
            copilotOpen={copilotOpen}
            onToggleCopilot={() => setCopilotOpen((open) => !open)}
            copilotTriggerRef={copilotTriggerRef}
          />
          <NoticeStrip />
          <main className="app-shell-main" id="main-content" tabIndex="-1">
            {isOffline && (
              <div className="offline-banner" role="status">
                <span>Campus services are temporarily unavailable.</span>
                <button type="button" onClick={refetch}>
                  Retry
                </button>
              </div>
            )}
            <div className="page-container">
              <Outlet
                context={{
                  onOpenPostRequirement: () => setPostModalOpen(true),
                  feedRevision,
                  isAuthenticated,
                }}
              />
            </div>
            <Toast message={toastMessage} onClose={() => setToastMessage('')} />
          </main>
        </div>
      </div>
      <BottomTabBar
        user={user}
        isAuthenticated={isAuthenticated}
        onSignOut={handleSignOut}
      />
      <PostRequirementModal
        open={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        onPost={handleCreatePost}
      />
      <CopilotWidget
        open={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        triggerRef={copilotTriggerRef}
      />
    </div>
  );
}
