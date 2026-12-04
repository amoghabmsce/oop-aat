import React from 'react';
import ProfileSectionCard from './ProfileSectionCard.jsx';
import TagList from './TagList.jsx';

export default function SkillsCard({ profile, own, onAdd }) {
  const teaches = profile.skillsITeach || [];
  const wantsToLearn = profile.skillsIWantToLearn || [];
  const empty = !teaches.length && !wantsToLearn.length;
  const emptyText = empty
    ? own
      ? 'Add skills you teach or want to learn.'
      : 'No skills added yet.'
    : '';

  return (
    <ProfileSectionCard
      eyebrow="Peer learning"
      title="Skills"
      empty={emptyText}
      onAdd={own && empty ? onAdd : undefined}
    >
      <div className="profile-skill-groups">
        {teaches.length > 0 && (
          <div>
            <h3>Skills I teach</h3>
            <TagList tags={teaches} label="Skills I teach" />
          </div>
        )}
        {wantsToLearn.length > 0 && (
          <div>
            <h3>Want to learn</h3>
            <TagList tags={wantsToLearn} label="Skills I want to learn" />
          </div>
        )}
      </div>
    </ProfileSectionCard>
  );
}
