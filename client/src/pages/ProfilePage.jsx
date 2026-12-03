import React, { useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useProfile } from '../hooks/useProfile.js';
import { useProfilePosts } from '../hooks/useProfilePosts.js';
import { profilePath } from '../utils/profilePath.js';
import BackButton from '../components/BackButton.jsx';
import Toast from '../components/Toast.jsx';
import AboutCard from '../components/profile/AboutCard.jsx';
import ContactCard from '../components/profile/ContactCard.jsx';
import ProfileHeader from '../components/profile/ProfileHeader.jsx';
import ProfilePostsSection from '../components/profile/ProfilePostsSection.jsx';
import ProfileViewSkeleton from '../components/profile/ProfileViewSkeleton.jsx';
import SkillsCard from '../components/profile/SkillsCard.jsx';
import '../styles/identity.css';

export default function ProfilePage() {
  const { userId, username } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { profile, loading, error, retry } = useProfile({ userId, username });
  const postsState = useProfilePosts(profile?.id);
  const currentUserId = user?.id || user?._id;
  const own = Boolean(
    profile && ((!userId && !username) || String(profile.id) === String(currentUserId))
  );

  // Redirect /profile/:userId to canonical /u/:username (or /profile for own)
  useEffect(() => {
    if (!profile) return;
    if (userId && currentUserId && String(profile.id) === String(currentUserId)) {
      navigate('/profile', { replace: true });
      return;
    }
    if (userId && profile.username) {
      navigate(profilePath(profile), { replace: true });
    }
  }, [userId, currentUserId, profile, navigate]);

  useEffect(() => {
    document.title = own ? 'Your profile · Campus Connect' : 'Profile · Campus Connect';
  }, [own]);

  useEffect(() => {
    if (location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
  }, [location.hash, profile]);

  const clearSavedState = () => {
    if (location.state?.profileUpdated) {
      navigate(location.pathname, { replace: true, state: null });
    }
  };

  if (loading)
    return (
      <div className="profile-page">
        <ProfileViewSkeleton />
      </div>
    );

  if (error?.status === 404 || error?.details?.code === 'USER_NOT_FOUND' || error?.details?.code === 'PROFILE_NOT_FOUND') {
    return (
      <div className="profile-page profile-state" role="status">
        <h1>Profile not found</h1>
        <p>This profile isn&apos;t available.</p>
        <button type="button" onClick={() => navigate('/')}>
          Return home
        </button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="profile-page profile-state" role="alert">
        <h1>We couldn't load this profile</h1>
        <p>{error.message}</p>
        <button type="button" onClick={retry}>
          Retry
        </button>
      </div>
    );
  }

  if (!profile) return null;

  const goToEdit = (section) => navigate(`/profile/edit${section ? `#${section}` : ''}`);

  const hasAbout = Boolean(profile.bio);
  const hasSkills =
    (profile.skillsITeach && profile.skillsITeach.length > 0) ||
    (profile.skillsIWantToLearn && profile.skillsIWantToLearn.length > 0);
  const showContact = own || Boolean(profile.email || profile.collegeEmail);

  return (
    <div className="profile-page">
      {userId && !own && (
        <div className="profile-back-row">
          <BackButton variant="with-label" label="Back" fallbackTarget="/" />
        </div>
      )}
      <div className="profile-view-grid">
        <div className="profile-main-column">
          <ProfileHeader
            profile={profile}
            own={own}
            onEdit={() => goToEdit()}
          />
          {(own || hasAbout) && (
            <AboutCard profile={profile} own={own} onAdd={() => goToEdit('about')} />
          )}
          {(own || hasSkills) && (
            <SkillsCard profile={profile} own={own} onAdd={() => goToEdit('skills')} />
          )}
          <ProfilePostsSection
            section={postsState.section}
            onSectionChange={postsState.setSection}
            kind={postsState.kind}
            onKindChange={postsState.setKind}
            items={postsState.items}
            nextCursor={postsState.nextCursor}
            loading={postsState.loading}
            loadingMore={postsState.loadingMore}
            error={postsState.error}
            onRetry={postsState.retry}
            onLoadMore={postsState.loadMore}
            own={own}
          />
        </div>

        {showContact && (
          <aside className="profile-contact-column">
            <ContactCard profile={{ ...profile, collegeEmail: profile.email || profile.collegeEmail }} />
          </aside>
        )}
      </div>
      <Toast
        message={location.state?.profileUpdated ? 'Profile updated' : ''}
        onClose={clearSavedState}
      />
    </div>
  );
}
