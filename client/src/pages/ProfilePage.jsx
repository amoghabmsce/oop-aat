import React, { useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useProfile } from '../hooks/useProfile.js';
import BackButton from '../components/BackButton.jsx';
import Toast from '../components/Toast.jsx';
import AboutCard from '../components/profile/AboutCard.jsx';
import ContactCard from '../components/profile/ContactCard.jsx';
import ProfileHeader from '../components/profile/ProfileHeader.jsx';
import ProfileViewSkeleton from '../components/profile/ProfileViewSkeleton.jsx';
import SkillsCard from '../components/profile/SkillsCard.jsx';

export default function ProfilePage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { profile, loading, error, retry } = useProfile(userId);
  const currentUserId = user?.id || user?._id;
  const own = Boolean(
    profile && (!userId || String(profile.id) === String(currentUserId))
  );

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
  if (error?.status === 404) {
    return (
      <div className="profile-page profile-state" role="status">
        <h1>404 - Profile not found</h1>
        <p>This profile is unavailable.</p>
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
          <AboutCard profile={profile} own={own} onAdd={() => goToEdit('about')} />
          <SkillsCard profile={profile} own={own} onAdd={() => goToEdit('skills')} />
        </div>
        <aside className="profile-contact-column">
          <ContactCard profile={profile} />
        </aside>
      </div>
      <Toast
        message={location.state?.profileUpdated ? 'Profile updated' : ''}
        onClose={clearSavedState}
      />
    </div>
  );
}
