import React, { useState } from 'react';
import Avatar from '../Avatar.jsx';

const formatMemberSince = (date) => {
  if (!date) return '';
  const dateStr = typeof date === 'string' && date.length === 7 ? `${date}-01` : date;
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime())
    ? ''
    : parsed.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
};

const formatYear = (year) =>
  year === 'Postgraduate'
    ? year
    : {
        '1st': '1',
        '2nd': '2',
        '3rd': '3',
        '4th': '4',
      }[year] || year;

export default function ProfileHeader({ profile, own, onEdit }) {
  const [copied, setCopied] = useState(false);
  const departmentYear = [
    profile.department,
    profile.role === 'student' && (profile.year || profile.yearOfStudy)
      ? profile.yearOfStudy === 'Postgraduate' || profile.year === 'Postgraduate'
        ? 'Postgraduate'
        : `Year ${formatYear(profile.year || profile.yearOfStudy)}`
      : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const memberSince = formatMemberSince(profile.memberSince);
  const postsCount = profile.counts?.posts ?? 0;
  const teamsCount = profile.counts?.teams ?? 0;

  const handleCopyId = async () => {
    if (!profile.username || !navigator?.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(`@${profile.username}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section className="profile-header-card" aria-labelledby="profile-name">
      <div className={`profile-cover ${`profile-cover-${profile.cover || 'atlas'}`}`} />
      <div className="profile-header-content">
        <div className="profile-identity-row">
          <Avatar
            src={profile.avatar || profile.avatarUrl}
            name={profile.fullName}
            alt={profile.fullName}
            className="profile-avatar"
          />

          <div className="profile-identity">
            <div className="profile-name-row">
              <h1 id="profile-name">{profile.fullName}</h1>
              <span className="profile-badge">{profile.role}</span>
            </div>
            {profile.headline && <p className="profile-headline">{profile.headline}</p>}
            <div className="profile-chip-row">
              {profile.availabilityStatus && (
                <span className="profile-availability">{profile.availabilityStatus}</span>
              )}
              {departmentYear && <span>{departmentYear}</span>}
            </div>
            {(profile.location || profile.pronouns || profile.username) && (
              <p className="profile-meta">
                {profile.username && (
                  <>
                    <span>@{profile.username}</span>{' '}
                    <button
                      type="button"
                      className="profile-copy-id-btn"
                      aria-label={`Copy Campus Connect ID @${profile.username}`}
                      onClick={handleCopyId}
                    >
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </>
                )}
                {[profile.location, profile.pronouns].filter(Boolean).length > 0 &&
                  ` · ${[profile.location, profile.pronouns].filter(Boolean).join(' · ')}`}
              </p>
            )}
          </div>
          {own && (
            <div className="profile-header-actions">
              <button type="button" className="profile-button-primary" onClick={onEdit}>
                Edit profile
              </button>
            </div>
          )}
        </div>
        <div className="profile-header-footer">
          <ul className="profile-counts" aria-label="Profile activity counts">
            <li>
              <strong>{postsCount}</strong>
              <span>Posts</span>
            </li>
            <li>
              <strong>{teamsCount}</strong>
              <span>Teams</span>
            </li>
          </ul>
          {memberSince && <p className="profile-member-since">Member since {memberSince}</p>}
        </div>
      </div>
    </section>
  );
}
