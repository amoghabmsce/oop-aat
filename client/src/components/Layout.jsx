import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';
import BottomTabBar from './BottomTabBar.jsx';
import CopilotWidget from './CopilotWidget.jsx';
import PostRequirementModal from './PostRequirementModal.jsx';
import Toast from './Toast.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useHealth } from '../hooks/useHealth.js';
import { useHomeStatus } from '../features/home/useHomeStatus.js';
import { feedService } from '../services/feed.js';
import '../styles/tokens.css';
import '../styles/dashboard.css';

export default function Layout() {
  const { health, loading, refetch } = useHealth();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const isOffline = !loading && !health;
  const [mobileSidebarOpen, setMobileSidebarOpen] = React.useState(false);
  const [postModalOpen, setPostModalOpen] = React.useState(false);
  const [copilotOpen, setCopilotOpen] = React.useState(false);
  const [toastMessage, setToastMessage] = React.useState('');
  const [feedRevision, setFeedRevision] = React.useState(0);
  const [homeStatusParams, setHomeStatusParams] = React.useState({});
  const copilotTriggerRef = React.useRef(null);

  const { unreadCount, notice, newPostsCount, refetch: refetchStatus } = useHomeStatus(
    isAuthenticated ? { ...homeStatusParams, enabled: true } : { enabled: false }
  );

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
    <div className="stitch-layout-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      {/* Recreated Stitch Sidebar */}
      <Sidebar
        user={user}
        isAuthenticated={isAuthenticated}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSignOut={handleSignOut}
      />

      {/* Main Workspace Frame */}
      <div className="stitch-workspace-frame">
        {/* Recreated Stitch Top Navigation Bar */}
        <Navbar
          user={user}
          isAuthenticated={isAuthenticated}
          unreadCount={unreadCount}
          onOpenNotifications={() => navigate('/notifications')}
          copilotOpen={copilotOpen}
          onToggleCopilot={() => setCopilotOpen((open) => !open)}
          copilotTriggerRef={copilotTriggerRef}
          onToggleMobileSidebar={() => setMobileSidebarOpen((open) => !open)}
        />

        <main className="stitch-main-content" id="main-content" tabIndex="-1">
          {isOffline && (
            <div className="offline-banner" role="status">
              <span>Campus services are temporarily unavailable.</span>
              <button type="button" onClick={refetch}>
                Retry
              </button>
            </div>
          )}
          <Outlet
            context={{
              onOpenPostRequirement: () => setPostModalOpen(true),
              feedRevision,
              isAuthenticated,
              unreadCount,
              notice,
              newPostsCount,
              setHomeStatusParams,
              refetchStatus,
            }}
          />
          <Toast message={toastMessage} onClose={() => setToastMessage('')} />
        </main>
      </div>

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
      {/* Mobile persistent bottom navigation bar */}
      <BottomTabBar
        user={user}
        isAuthenticated={isAuthenticated}
        onSignOut={handleSignOut}
      />
    </div>
  );
}
