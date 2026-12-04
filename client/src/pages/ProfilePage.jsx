import React, { useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useProfile } from '../hooks/useProfile.js';
import { useProfilePosts } from '../hooks/useProfilePosts.js';
import { profilePath } from '../utils/profilePath.js';
import BackButton from '../components/BackButton.jsx';
import CollapsibleSection from '../components/CollapsibleSection.jsx';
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

  const showContact = own || Boolean(profile.email || profile.collegeEmail);
  const counts = profile.counts || {};
  const skillsCount = counts.skillPosts ?? 0;
  const teamsCount = counts.teamPosts ?? 0;
  const activitySummary =
    skillsCount === 0 && teamsCount === 0
      ? 'No posts yet'
      : `${skillsCount} Skill Share · ${teamsCount} Teams`;

  return (
    <div className="profile-page">
      {(userId || username) && !own && (
        <div className="profile-back-row">
          <BackButton variant="with-label" label="Back" fallbackTarget="/" />
        </div>
      )}
      <div className={`profile-view-grid${showContact ? '' : ' profile-view-grid--single'}`}>
        <div className="profile-main-column">
          <ProfileHeader
            profile={profile}
            own={own}
            onEdit={() => goToEdit()}
          />
          <AboutCard profile={profile} own={own} onAdd={() => goToEdit('about')} />
          <SkillsCard profile={profile} own={own} onAdd={() => goToEdit('skills')} />
          <CollapsibleSection
            title="Activity"
            summary={activitySummary}
            storageKey={`cc_profile_activity_${currentUserId || 'anon'}_${profile.id}`}
            defaultOpen={true}
          >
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
              hideTitle={true}
            />
          </CollapsibleSection>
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
