import React from 'react';
import {
  AVAILABILITY_OPTIONS,
  COVER_OPTIONS,
  PRONOUN_OPTIONS,
  YEAR_OF_STUDY_OPTIONS,
} from '../../constants/profileOptions.js';
import { DEPARTMENTS } from '../../../../shared/constants/departments.js';
import TagInput from '../TagInput.jsx';

function Field({ id, label, error, helper, children }) {
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : undefined;
  const control = React.cloneElement(children, {
    id,
    'aria-describedby': describedBy,
    'aria-invalid': Boolean(error),
  });
  return (
    <div className="profile-field">
      <label htmlFor={id}>{label}</label>
      {control}
      {(helper || error) && (
        <div className="profile-field-helper">
          <span>{helper}</span>
          {error && <span className="profile-field-error" id={errorId}>{error}</span>}
        </div>
      )}
    </div>
  );
}

export default function ProfileEditForm({
  profile,
  draft,
  errors,
  avatarPreview,
  avatarFile,
  disabled,
  onChange,
  onAvatarChange,
  onSubmit,
  onCancel,
  onUseHeadlineSuggestion,
}) {
  const headlineSuggestion = [
    draft.department,
    profile.role === 'student' && draft.yearOfStudy
      ? draft.yearOfStudy === 'Postgraduate'
        ? 'Postgraduate'
        : `Year ${{ '1st': '1', '2nd': '2', '3rd': '3', '4th': '4' }[draft.yearOfStudy] || draft.yearOfStudy}`
      : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const textField = (id, label, maxLength, helper = '') => (
    <Field
      id={id}
      label={label}
      error={errors[id]}
      helper={helper}
    >
      <input
        type="text"
        value={draft[id] || ''}
        maxLength={maxLength}
        required={id === 'fullName'}
        disabled={disabled}
        onChange={(event) => onChange(id, event.target.value)}
      />
    </Field>
  );

  return (
    <form onSubmit={onSubmit}>
      <section className="profile-edit-section" id="identity">
        <h2>Identity</h2>
        <div className="profile-avatar-edit">
          {avatarPreview ? (
            <img
              className="profile-avatar"
              src={avatarPreview}
              alt={draft.fullName || 'Profile photo preview'}
            />
          ) : (
            <div
              className="profile-avatar profile-avatar-initials"
              role="img"
              aria-label={`${draft.fullName || 'Profile'} initials`}
            >
              {(draft.fullName || '').split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase()}
            </div>
          )}
          <div className="profile-field">
            <label htmlFor="avatar">Profile photo (JPG or PNG, up to 2 MB)</label>
            <input
              id="avatar"
              type="file"
              accept="image/jpeg,image/png"
              disabled={disabled}
              onChange={onAvatarChange}
              aria-describedby={errors.avatar ? 'avatar-error' : undefined}
              aria-invalid={Boolean(errors.avatar)}
            />
            {errors.avatar && <span className="profile-field-error" id="avatar-error">{errors.avatar}</span>}
            {avatarFile && <span className="profile-field-helper">{avatarFile.name}</span>}
          </div>
        </div>
        <div className="profile-field">
          <span className="profile-field-label">Cover</span>
          <div className="profile-cover-options" role="group" aria-label="Choose profile cover">
            {COVER_OPTIONS.map((cover) => (
              <button
                type="button"
                key={cover.id}
                className={`profile-cover-choice ${cover.className}`}
                aria-pressed={draft.cover === cover.id}
                disabled={disabled}
                onClick={() => onChange('cover', cover.id)}
              >
                {cover.label}
              </button>
            ))}
          </div>
        </div>
        {textField('fullName', 'Full name', 60)}
        {textField('username', 'Campus Connect ID', 20, '3–20 lowercase letters, numbers, underscores, or periods (changeable once every 30 days).')}
        <Field id="pronouns" label="Pronouns" error={errors.pronouns}>
          <select
            value={draft.pronouns}
            disabled={disabled}
            onChange={(event) => onChange('pronouns', event.target.value)}
          >
            <option value="">Select pronouns</option>
            {PRONOUN_OPTIONS.map((option) => <option key={option}>{option}</option>)}
          </select>
        </Field>
      </section>

      <section className="profile-edit-section" id="about">
        <h2>About</h2>
        <Field id="headline" label="Headline" error={errors.headline}>
          <input
            type="text"
            value={draft.headline}
            maxLength={80}
            disabled={disabled}
            onChange={(event) => onChange('headline', event.target.value)}
          />
        </Field>
        {headlineSuggestion && (
          <button
            className="profile-button-secondary"
            type="button"
            disabled={disabled}
            onClick={() => onUseHeadlineSuggestion(headlineSuggestion)}
          >
            Use suggestion: {headlineSuggestion}
          </button>
        )}
        <Field id="bio" label="Bio" error={errors.bio} helper={`${draft.bio.length}/300`}>
          <textarea
            value={draft.bio}
            maxLength={300}
            disabled={disabled}
            onChange={(event) => onChange('bio', event.target.value)}
          />
        </Field>
        {textField('location', 'Location', 60)}
      </section>

      <section className="profile-edit-section" id="academic">
        <h2>Academic</h2>
        <Field id="department" label="Department" error={errors.department}>
          <select
            value={draft.department}
            disabled={disabled}
            onChange={(event) => onChange('department', event.target.value)}
          >
            <option value="">Select department</option>
            {DEPARTMENTS.map((department) => (
              <option key={department} value={department}>{department}</option>
            ))}
          </select>
        </Field>
        {profile.role === 'student' && (
          <Field id="yearOfStudy" label="Year of study" error={errors.yearOfStudy}>
            <select
              value={draft.yearOfStudy}
              disabled={disabled}
              onChange={(event) => onChange('yearOfStudy', event.target.value)}
            >
              <option value="">Select year</option>
              {YEAR_OF_STUDY_OPTIONS.map((year) => (
                <option key={year} value={year}>
                  {year === 'Postgraduate' ? year : `${year} year`}
                </option>
              ))}
            </select>
          </Field>
        )}
      </section>

      <section className="profile-edit-section" id="skills">
        <h2>Skills and interests</h2>
        <Field id="availabilityStatus" label="Availability">
          <select
            value={draft.availabilityStatus}
            disabled={disabled}
            onChange={(event) => onChange('availabilityStatus', event.target.value)}
          >
            {AVAILABILITY_OPTIONS.map((option) => (
              <option key={option} value={option === 'None' ? '' : option}>{option}</option>
            ))}
          </select>
        </Field>
        <TagInput
          id="interests"
          label="Interests"
          tags={draft.interests}
          onChange={(value) => onChange('interests', value)}
          disabled={disabled}
          error={errors.interests}
        />
        <TagInput
          id="skillsITeach"
          label="Skills I teach"
          tags={draft.skillsITeach}
          onChange={(value) => onChange('skillsITeach', value)}
          disabled={disabled}
          error={errors.skillsITeach}
        />
        <TagInput
          id="skillsIWantToLearn"
          label="Want to learn"
          tags={draft.skillsIWantToLearn}
          onChange={(value) => onChange('skillsIWantToLearn', value)}
          disabled={disabled}
          error={errors.skillsIWantToLearn}
        />
      </section>

      <section className="profile-edit-section" id="contact">
        <h2>Contact</h2>
        <div className="profile-field">
          <span className="profile-field-label">College email</span>
          <div className="profile-readonly">
            <span>{profile.collegeEmail}</span>
            <span className="profile-verified">
              {profile.emailVerified ? 'Verified' : 'Verification not available'}
            </span>
          </div>
        </div>
      </section>

      <div className="profile-edit-actions">
        <button type="button" className="profile-cancel" onClick={onCancel} disabled={disabled}>
          Cancel
        </button>
        <button type="submit" className="profile-save" disabled={disabled}>
          {disabled && <span className="profile-save-spinner" aria-hidden="true" />}
          {disabled ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
