import React, { useEffect, useMemo, useState } from 'react';
import { useBlocker, useLocation, useNavigate } from 'react-router-dom';
import { useProfile } from '../hooks/useProfile.js';
import { useUpdateProfile } from '../hooks/useUpdateProfile.js';
import { profileApi } from '../api/profileApi.js';
import { validateUsername } from '../../../shared/validators/username.js';
import ProfileEditForm from '../components/profile/ProfileEditForm.jsx';
import Toast from '../components/Toast.jsx';
import UnsavedChangesModal from '../components/UnsavedChangesModal.jsx';

const editableDraft = (profile) => ({
  fullName: profile.fullName || '',
  username: profile.username || '',
  pronouns: profile.pronouns || '',
  cover: profile.cover || 'atlas',
  headline: profile.headline || '',
  bio: profile.bio || '',
  location: profile.location || '',
  department: profile.department || '',
  yearOfStudy: profile.yearOfStudy || '',
  interests: [...(profile.interests || [])],
  skillsITeach: [...(profile.skillsITeach || [])],
  skillsIWantToLearn: [...(profile.skillsIWantToLearn || [])],
  availabilityStatus: profile.availabilityStatus || '',
});

export default function ProfileEditPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, loading, error } = useProfile();
  const { save, saving } = useUpdateProfile();
  const [draft, setDraft] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState('');
  const [allowNavigation, setAllowNavigation] = useState(false);

  useEffect(() => {
    document.title = 'Edit profile · Campus Connect';
  }, []);

  useEffect(() => {
    if (profile && !draft) setDraft(editableDraft(profile));
  }, [profile, draft]);

  useEffect(() => {
    if (!location.hash || !draft) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [location.hash, draft]);

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  const isDirty = useMemo(() => {
    if (!profile || !draft) return false;
    return (
      Boolean(avatarFile) ||
      JSON.stringify(draft) !== JSON.stringify(editableDraft(profile))
    );
  }, [profile, draft, avatarFile]);
  const blocker = useBlocker(isDirty && !allowNavigation);

  useEffect(() => {
    if (allowNavigation) {
      navigate('/profile', { replace: true, state: { profileUpdated: true } });
    }
  }, [allowNavigation, navigate]);

  const updateField = (field, value) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
    setToast('');
  };

  const handleAvatarChange = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setErrors((current) => ({ ...current, avatar: 'Choose a JPG or PNG image.' }));
      event.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors((current) => ({ ...current, avatar: 'Avatar must be 2 MB or smaller.' }));
      event.target.value = '';
      return;
    }
    setErrors((current) => ({ ...current, avatar: '' }));
    setAvatarFile(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setToast('');
    setErrors({});
    const validationErrors = {};
    if (draft.fullName.trim().length < 2 || draft.fullName.trim().length > 60) {
      validationErrors.fullName = 'Full name must be 2 to 60 characters.';
    }
    if (draft.username && draft.username !== profile?.username) {
      const check = validateUsername(draft.username);
      if (!check.valid) {
        validationErrors.username = check.message;
      }
    }
    if (draft.headline.length > 80)
      validationErrors.headline = 'Headline cannot exceed 80 characters.';
    if (draft.bio.length > 300)
      validationErrors.bio = 'Bio cannot exceed 300 characters.';
    if (draft.location.length > 60)
      validationErrors.location = 'Location cannot exceed 60 characters.';
    for (const [field, tags] of Object.entries(draft)) {
      if (
        Array.isArray(tags) &&
        (tags.length > 10 || tags.some((tag) => tag.length > 24))
      ) {
        validationErrors[field] = 'Use up to 10 tags, each no longer than 24 characters.';
      }
    }
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      setToast('Please correct the highlighted fields.');
      return;
    }
    try {
      const { username: nextUsername, ...profileFields } = draft;
      if (nextUsername && nextUsername !== profile?.username) {
        await profileApi.updateUsername(nextUsername);
      }
      await save(profileFields, avatarFile);
      setAllowNavigation(true);
    } catch (saveError) {
      const field = saveError.details?.field;
      if (field) {
        setErrors((current) => ({
          ...current,
          [field]: saveError.details.message,
        }));
      }
      setToast(
        saveError.profileFieldsWereSaved
          ? 'Profile details saved, but the avatar upload failed. Your form is still here.'
          : saveError.message || 'Profile update failed. Your changes are still here.'
      );
    }
  };

  const closeModal = () => blocker.reset?.();
  const discardChanges = () => blocker.proceed?.();

  if (loading) {
    return (
      <div className="profile-page">
        <p className="profile-state">Loading your profile…</p>
      </div>
    );
  }
  if (error || !profile || !draft) {
    return (
      <div className="profile-page profile-state" role="alert">
        <h1>We couldn't load your profile</h1>
        <p>{error?.message || 'Your profile is unavailable.'}</p>
        <button type="button" onClick={() => navigate('/profile')}>
          Return to profile
        </button>
      </div>
    );
  }

  return (
    <main className="profile-edit-page">
      <header>
        <span className="profile-eyebrow">Account</span>
        <h1>Edit profile</h1>
      </header>
      <ProfileEditForm
        profile={profile}
        draft={draft}
        errors={errors}
        avatarPreview={avatarPreview || profile.avatarUrl}
        avatarFile={avatarFile}
        disabled={saving}
        onChange={updateField}
        onAvatarChange={handleAvatarChange}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/profile')}
        onUseHeadlineSuggestion={(value) => updateField('headline', value.slice(0, 80))}
      />
      <Toast message={toast} variant="error" onClose={() => setToast('')} />
      <UnsavedChangesModal
        isOpen={blocker.state === 'blocked'}
        title="Discard changes?"
        message="Your edits to your profile won't be saved."
        onKeepEditing={closeModal}
        onDiscard={discardChanges}
      />
    </main>
  );
}
