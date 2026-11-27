import React from 'react';
import ProfileSectionCard from './ProfileSectionCard.jsx';
import TagList from './TagList.jsx';

export default function AboutCard({ profile, own, onAdd }) {
  const empty = !profile.bio && !profile.interests?.length;
  if (!own && empty) return null;

  return (
    <ProfileSectionCard
      eyebrow="Introduction"
      title="About me"
      empty={own && empty ? 'Add a short bio or interests to introduce yourself.' : ''}
      onAdd={own && empty ? onAdd : undefined}
    >
      {profile.bio && <p className="profile-bio">{profile.bio}</p>}
      <TagList tags={profile.interests} label="Interests" />
    </ProfileSectionCard>
  );
}
