import React from 'react';
import ProfileSectionCard from './ProfileSectionCard.jsx';
import TagList from './TagList.jsx';

export default function AboutCard({ profile, own, onAdd }) {
  const empty = !profile.bio && !profile.interests?.length;
  const firstName = (profile.name || 'This student').trim().split(/\s+/)[0];
  const emptyText = empty
    ? own
      ? 'Add a short bio or interests to introduce yourself.'
      : `${firstName} hasn't added an introduction yet.`
    : '';

  return (
    <ProfileSectionCard
      eyebrow="Introduction"
      title="About me"
      empty={emptyText}
      onAdd={own && empty ? onAdd : undefined}
    >
      {profile.bio && <p className="profile-bio">{profile.bio}</p>}
      <TagList tags={profile.interests} label="Interests" />
    </ProfileSectionCard>
  );
}
