import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '../components/BackButton.jsx';
import TagInput from '../features/teammates/components/TagInput.jsx';
import Toast from '../components/Toast.jsx';
import { createTeammatePost } from '../features/teammates/api.js';
import { getTodayDateString } from '../features/teammates/constants.js';
import '../styles/teammates.css';

export default function FindTeammatesNewPage() {
  const navigate = useNavigate();
  const today = getTodayDateString();

  const [formData, setFormData] = useState({
    event_name: '',
    event_date: '',
    event_location: '',
    title: '',
    description: '',
    roles: [],
    skills: [],
    team_size: 4,
    apply_by: '',
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const fieldRefs = {
    event_name: useRef(null),
    event_date: useRef(null),
    event_location: useRef(null),
    title: useRef(null),
    description: useRef(null),
    roles: useRef(null),
    skills: useRef(null),
    team_size: useRef(null),
    apply_by: useRef(null),
  };

  useEffect(() => {
    document.title = 'Post a Team Request | Campus Connect';
  }, []);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.event_name.trim()) {
      errs.event_name = 'Event name is required.';
    } else if (formData.event_name.trim().length > 80) {
      errs.event_name = 'Event name cannot exceed 80 characters.';
    }

    if (!formData.event_date) {
      errs.event_date = 'Event date is required.';
    } else if (formData.event_date < today) {
      errs.event_date = 'Event date cannot be in the past.';
    }

    if (!formData.event_location.trim()) {
      errs.event_location = 'Event location is required.';
    } else if (formData.event_location.trim().length > 80) {
      errs.event_location = 'Event location cannot exceed 80 characters.';
    }

    if (!formData.title.trim()) {
      errs.title = 'Project title is required.';
    } else if (formData.title.trim().length > 80) {
      errs.title = 'Project title cannot exceed 80 characters.';
    }

    if (!formData.description.trim()) {
      errs.description = 'Description is required.';
    } else if (formData.description.trim().length > 500) {
      errs.description = 'Description cannot exceed 500 characters.';
    }

    if (formData.skills.length === 0) {
      errs.skills = 'At least 1 skill tag is required.';
    }

    const teamSizeNum = Number(formData.team_size);
    if (!teamSizeNum || teamSizeNum < 2 || teamSizeNum > 10) {
      errs.team_size = 'Team size must be between 2 and 10.';
    }

    if (!formData.apply_by) {
      errs.apply_by = 'Apply-by date is required.';
    } else if (formData.apply_by < today) {
      errs.apply_by = 'Apply-by date cannot be in the past.';
    } else if (formData.event_date && formData.apply_by > formData.event_date) {
      errs.apply_by = 'Apply-by date must be on or before the event date.';
    }

    return errs;
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setGeneralError('');
    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      // Move focus to first invalid field
      const firstErrorField = Object.keys(validationErrors)[0];
      const element = fieldRefs[firstErrorField]?.current;
      if (element) {
        element.focus();
        if (element.scrollIntoView) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      return;
    }

    try {
      setSubmitting(true);
      const res = await createTeammatePost({
        event_name: formData.event_name.trim(),
        event_date: formData.event_date,
        event_location: formData.event_location.trim(),
        title: formData.title.trim(),
        description: formData.description.trim(),
        roles: formData.roles,
        skills: formData.skills,
        team_size: Number(formData.team_size),
        apply_by: formData.apply_by,
      });

      setToastMessage('Team request posted');
      setTimeout(() => {
        navigate(`/find-teammates/${res.id}`);
      }, 500);
    } catch (err) {
      setGeneralError(err.message || 'Failed to post team request.');
      // Map server field errors to the corresponding field
      const code = err.data?.error?.code;
      if (code === 'PAST_EVENT_DATE') {
        setErrors((prev) => ({
          ...prev,
          event_date: 'Event date cannot be in the past.',
        }));
      } else if (code === 'PAST_APPLY_BY') {
        setErrors((prev) => ({
          ...prev,
          apply_by: 'Apply-by date cannot be in the past.',
        }));
      } else if (code === 'APPLY_BY_AFTER_EVENT') {
        setErrors((prev) => ({
          ...prev,
          apply_by: 'Apply-by date must be on or before the event date.',
        }));
      } else if (code === 'INVALID_TEAM_SIZE') {
        setErrors((prev) => ({
          ...prev,
          team_size: 'Team size must be between 2 and 10.',
        }));
      } else if (code === 'INVALID_SKILLS' || code === 'SKILL_TOO_LONG') {
        setErrors((prev) => ({ ...prev, skills: err.data.error.message }));
      } else if (code === 'ROLE_TOO_LONG') {
        setErrors((prev) => ({ ...prev, roles: err.data.error.message }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="team-form-container" aria-labelledby="form-page-title">
      <div className="team-detail-back-row">
        <BackButton label="Back to Find Teammates" fallbackTarget="/find-teammates" />
      </div>

      <header className="team-page-header">
        <h1 id="form-page-title" className="text-page-title">
          Post a team request
        </h1>
        <button
          type="button"
          className="team-btn-secondary team-footer-btn"
          onClick={() => navigate('/find-teammates')}
          disabled={submitting}
        >
          Cancel
        </button>
      </header>

      {generalError && (
        <div className="team-error-state" role="alert" style={{ marginBottom: '16px' }}>
          <p>{generalError}</p>
          <button
            type="button"
            className="team-btn-secondary team-footer-btn"
            onClick={handleSubmit}
            disabled={submitting}
          >
            Retry
          </button>
        </div>
      )}

      <form className="team-form-card" onSubmit={handleSubmit} noValidate>
        {/* 1. Event Name */}
        <div className="team-field-group">
          <div className="team-field-label-row">
            <label htmlFor="team-event-name" className="team-field-label">
              Event name <span aria-hidden="true">*</span>
            </label>
            <span className="team-field-counter">{formData.event_name.length}/80</span>
          </div>
          <input
            id="team-event-name"
            ref={fieldRefs.event_name}
            type="text"
            maxLength={80}
            required
            disabled={submitting}
            value={formData.event_name}
            onChange={(e) => handleChange('event_name', e.target.value)}
            placeholder="e.g. Campus Hackathon 2026, RoboSoccer Cup"
            className="team-text-input"
            aria-describedby={errors.event_name ? 'team-event-name-error' : undefined}
          />
          {errors.event_name && (
            <span id="team-event-name-error" className="team-field-error" role="alert">
              {errors.event_name}
            </span>
          )}
        </div>

        {/* 2. Event Date */}
        <div className="team-field-group">
          <label htmlFor="team-event-date" className="team-field-label">
            Event date <span aria-hidden="true">*</span>
          </label>
          <input
            id="team-event-date"
            ref={fieldRefs.event_date}
            type="date"
            min={today}
            required
            disabled={submitting}
            value={formData.event_date}
            onChange={(e) => handleChange('event_date', e.target.value)}
            className="team-text-input"
            aria-describedby={errors.event_date ? 'team-event-date-error' : undefined}
          />
          {errors.event_date && (
            <span id="team-event-date-error" className="team-field-error" role="alert">
              {errors.event_date}
            </span>
          )}
        </div>

        {/* 3. Event Location */}
        <div className="team-field-group">
          <div className="team-field-label-row">
            <label htmlFor="team-event-location" className="team-field-label">
              Event location <span aria-hidden="true">*</span>
            </label>
            <span className="team-field-counter">
              {formData.event_location.length}/80
            </span>
          </div>
          <input
            id="team-event-location"
            ref={fieldRefs.event_location}
            type="text"
            maxLength={80}
            required
            disabled={submitting}
            value={formData.event_location}
            onChange={(e) => handleChange('event_location', e.target.value)}
            placeholder="e.g. Tech Block Seminar Hall, Robotics Lab"
            className="team-text-input"
            aria-describedby={
              errors.event_location ? 'team-event-location-error' : undefined
            }
          />
          {errors.event_location && (
            <span
              id="team-event-location-error"
              className="team-field-error"
              role="alert"
            >
              {errors.event_location}
            </span>
          )}
        </div>

        {/* 4. Project Title */}
        <div className="team-field-group">
          <div className="team-field-label-row">
            <label htmlFor="team-title" className="team-field-label">
              Project title <span aria-hidden="true">*</span>
            </label>
            <span className="team-field-counter">{formData.title.length}/80</span>
          </div>
          <input
            id="team-title"
            ref={fieldRefs.title}
            type="text"
            maxLength={80}
            required
            disabled={submitting}
            value={formData.title}
            onChange={(e) => handleChange('title', e.target.value)}
            placeholder="e.g. Smart Campus Transit Tracker"
            className="team-text-input"
            aria-describedby={errors.title ? 'team-title-error' : undefined}
          />
          {errors.title && (
            <span id="team-title-error" className="team-field-error" role="alert">
              {errors.title}
            </span>
          )}
        </div>

        {/* 5. Description */}
        <div className="team-field-group">
          <div className="team-field-label-row">
            <label htmlFor="team-description" className="team-field-label">
              Description <span aria-hidden="true">*</span>
            </label>
            <span className="team-field-counter">{formData.description.length}/500</span>
          </div>
          <textarea
            id="team-description"
            ref={fieldRefs.description}
            rows={4}
            maxLength={500}
            required
            disabled={submitting}
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
            placeholder="What is your team building, and what problem are you solving?"
            className="team-textarea"
            aria-describedby={errors.description ? 'team-description-error' : undefined}
          />
          {errors.description && (
            <span id="team-description-error" className="team-field-error" role="alert">
              {errors.description}
            </span>
          )}
        </div>

        {/* 6. Roles Needed */}
        <TagInput
          id="team-roles"
          label="Roles needed (optional)"
          value={formData.roles}
          onChange={(newRoles) => handleChange('roles', newRoles)}
          maxTags={5}
          maxTagLength={24}
          placeholder="e.g. Frontend Dev, UI/UX"
          helperText="Specify up to 5 roles your team needs"
          disabled={submitting}
        />

        {/* 7. Skills Needed */}
        <TagInput
          id="team-skills"
          label="Skills needed"
          value={formData.skills}
          onChange={(newSkills) => handleChange('skills', newSkills)}
          maxTags={10}
          maxTagLength={24}
          placeholder="e.g. React, Python, Figma"
          helperText="Press Enter or comma to add each skill (1 to 10)"
          error={errors.skills}
          disabled={submitting}
        />

        {/* 8. Team Size */}
        <div className="team-field-group">
          <label htmlFor="team-size" className="team-field-label">
            Team size <span aria-hidden="true">*</span>
          </label>
          <select
            id="team-size"
            ref={fieldRefs.team_size}
            value={formData.team_size}
            onChange={(e) => handleChange('team_size', Number(e.target.value))}
            disabled={submitting}
            className="team-select"
            aria-describedby="team-size-helper"
          >
            {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((sz) => (
              <option key={sz} value={sz}>
                {sz} members
              </option>
            ))}
          </select>
          <span id="team-size-helper" className="team-field-helper">
            Including you
          </span>
          {errors.team_size && (
            <span id="team-size-error" className="team-field-error" role="alert">
              {errors.team_size}
            </span>
          )}
        </div>

        {/* 9. Apply By Date */}
        <div className="team-field-group">
          <label htmlFor="team-apply-by" className="team-field-label">
            Apply by date <span aria-hidden="true">*</span>
          </label>
          <input
            id="team-apply-by"
            ref={fieldRefs.apply_by}
            type="date"
            min={today}
            max={formData.event_date || undefined}
            required
            disabled={submitting}
            value={formData.apply_by}
            onChange={(e) => handleChange('apply_by', e.target.value)}
            className="team-text-input"
            aria-describedby={errors.apply_by ? 'team-apply-by-error' : undefined}
          />
          {errors.apply_by && (
            <span id="team-apply-by-error" className="team-field-error" role="alert">
              {errors.apply_by}
            </span>
          )}
        </div>

        {/* Form Actions */}
        <div className="team-form-actions">
          <button
            type="button"
            className="team-btn-secondary team-footer-btn"
            onClick={() => navigate('/find-teammates')}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="team-btn-primary team-footer-btn"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <svg
                  className="team-spinner"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                  <path d="M12 2a10 10 0 0 1 10 10" />
                </svg>
                Posting…
              </>
            ) : (
              'Post requirement'
            )}
          </button>
        </div>
      </form>

      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
    </section>
  );
}
