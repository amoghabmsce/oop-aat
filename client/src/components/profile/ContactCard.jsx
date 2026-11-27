import React from 'react';
import ProfileSectionCard from './ProfileSectionCard.jsx';

export default function ContactCard({ profile }) {
  const isCollegeDomain = profile.emailDomainAllowed !== false;
  const emailLabel = isCollegeDomain ? 'College email' : 'Contact email';

  return (
    <ProfileSectionCard eyebrow="Campus contact" title="Contact">
      <div className="profile-contact-email">
        <span className="profile-eyebrow">{emailLabel}</span>
        <a href={`mailto:${profile.collegeEmail}`}>{profile.collegeEmail}</a>
        <span className={profile.emailVerified ? 'profile-verified is-verified' : 'profile-verified'}>
          {profile.emailVerified ? 'Verified' : 'Not verified'}
        </span>
        {profile.emailDomainAllowed === false && (
          <span className="profile-domain-warning" role="note">
            This address is outside the configured campus email domains.
          </span>
        )}
      </div>
    </ProfileSectionCard>
  );
}
