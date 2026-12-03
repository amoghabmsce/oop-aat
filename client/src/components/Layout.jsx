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
import { useNotifications } from '../hooks/useNotifications.js';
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
  const [continueConversationId, setContinueConversationId] = React.useState(null);
  const [toastMessage, setToastMessage] = React.useState('');
  const [feedRevision, setFeedRevision] = React.useState(0);
  const [homeStatusParams, setHomeStatusParams] = React.useState({});
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const copilotTriggerRef = React.useRef(null);
  const notifyTriggerRef = React.useRef(null);

  const notificationsState = useNotifications({
    enabled: isAuthenticated,
    poll: true,
  });

  const handleToggleNotifications = () => {
    setNotificationsOpen((prev) => {
      const next = !prev;
      if (next) notificationsState.loadDropdown();
      return next;
    });
  };

  const handleSelectNotification = async (item) => {
    if (!item.read) {
      await notificationsState.markRead(item.id);
    }
    setNotificationsOpen(false);
    if (item.href) {
      navigate(item.href);
    } else {
      setToastMessage('This item is no longer available.');
    }
  };

  const handleContinueCopilotChat = (convId) => {
    setContinueConversationId(convId);
    setCopilotOpen(true);
  };

  const handleCloseCopilot = React.useCallback(() => {
    setCopilotOpen(false);
  }, []);

  const handleShowOnHome = (filter) => {
    const params = new URLSearchParams();
    params.set('copilot', '1');
    if (filter?.type && filter.type !== 'all') params.set('type', filter.type);
    if (filter?.department) params.set('department', filter.department);
    navigate(`/?${params.toString()}`);
  };

  const {
    unreadCount,
    notice,
    newPostsCount,
    refetch: refetchStatus,
  } = useHomeStatus(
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
          unreadCount={notificationsState.unreadCount || unreadCount}
          onOpenNotifications={handleToggleNotifications}
          notificationProps={{
            unreadCount: notificationsState.unreadCount,
            open: notificationsOpen,
            triggerRef: notifyTriggerRef,
            onToggle: handleToggleNotifications,
            onClose: () => setNotificationsOpen(false),
            items: notificationsState.dropdownItems,
            loading: notificationsState.dropdownLoading,
            error: notificationsState.dropdownError,
            onRetry: notificationsState.loadDropdown,
            onMarkAllRead: notificationsState.markAllRead,
            onSelectItem: handleSelectNotification,
            onSeeAll: () => {
              setNotificationsOpen(false);
              navigate('/notifications');
            },
          }}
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
              onContinueCopilotChat: handleContinueCopilotChat,
              feedRevision,
              isAuthenticated,
              unreadCount: notificationsState.unreadCount || unreadCount,
              refreshNotificationsCount: notificationsState.refreshUnreadCount,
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
        onClose={handleCloseCopilot}
        triggerRef={copilotTriggerRef}
        continueConversationId={continueConversationId}
        onShowOnHome={handleShowOnHome}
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
