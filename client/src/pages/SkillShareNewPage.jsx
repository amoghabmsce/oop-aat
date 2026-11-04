import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import TagInput from '../features/teammates/components/TagInput.jsx';
import InlineAlert from '../components/InlineAlert.jsx';
import Toast from '../components/Toast.jsx';
import { createSkillPost } from '../features/skillshare/api.js';
import { FORM_CATEGORIES, getErrorMessage } from '../features/skillshare/constants.js';
import '../styles/skillshare.css';

export default function SkillShareNewPage() {
  const navigate = useNavigate();

  const [type, setType] = useState('teach');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Programming');
  const [tags, setTags] = useState([]);
  const [description, setDescription] = useState('');
  const [availability, setAvailability] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const titleRef = useRef(null);
  const descRef = useRef(null);

  useEffect(() => {
    document.title = 'Share a Skill | Campus Connect';
  }, []);

  const validate = () => {
    const errs = {};
    if (!title.trim()) {
      errs.title = 'Skill title is required';
    } else if (title.trim().length > 80) {
      errs.title = 'Skill title must be 80 characters or less';
    }

    if (!category) {
      errs.category = 'Please select a category';
    }

    if (!description.trim()) {
      errs.description = 'Description is required';
    } else if (description.trim().length > 500) {
      errs.description = 'Description must be 500 characters or less';
    }

    if (availability.length > 100) {
      errs.availability = 'Availability note must be 100 characters or less';
    }

    setFieldErrors(errs);

    // Focus first invalid element
    if (errs.title && titleRef.current) {
      titleRef.current.focus();
    } else if (errs.description && descRef.current) {
      descRef.current.focus();
    }

    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate() || submitting) return;

    try {
      setSubmitting(true);
      setGeneralError(null);

      const postPayload = {
        type,
        title: title.trim(),
        category,
        tags,
        description: description.trim(),
        ...(availability.trim() ? { availability: availability.trim() } : {}),
      };

      const created = await createSkillPost(postPayload);
      setToastMessage('Post published');
      navigate(`/skills/${created.id}`);
    } catch (err) {
      setGeneralError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="skill-form-page-container">
      {/* Page Header */}
      <div className="skill-page-header skill-page-header--form">
        <h1 className="skill-page-title">Share a skill</h1>
        <Link
          to="/skills"
          className="skill-btn skill-btn--secondary"
          aria-label="Cancel and return to Skill Share"
        >
          Cancel
        </Link>
      </div>

      {generalError && (
        <div className="skill-dialog__alert">
          <InlineAlert
            variant="error"
            message={getErrorMessage(generalError)}
            action={{ label: 'Retry', onClick: handleSubmit }}
          />
        </div>
      )}

      <form onSubmit={handleSubmit} className="skill-form-card" noValidate>
        {/* 1. Post Type Radio Group */}
        <div className="skill-form-group">
          <label className="skill-form-label" id="post-type-label">
            Post type <span className="skill-form-required">*</span>
          </label>
          <div
            className="skill-type-selector"
            role="radiogroup"
            aria-labelledby="post-type-label"
            aria-describedby="post-type-helper"
          >
            <label
              className={`skill-type-option${type === 'teach' ? ' is-selected' : ''}`}
            >
              <input
                type="radio"
                name="skill-post-type"
                value="teach"
                checked={type === 'teach'}
                onChange={() => setType('teach')}
                disabled={submitting}
              />
              <span className="skill-type-option__content">
                <span className="skill-type-option__title">I can teach this</span>
                <span className="skill-type-option__desc">
                  Share knowledge or mentor others
                </span>
              </span>
            </label>

            <label
              className={`skill-type-option${type === 'learn' ? ' is-selected' : ''}`}
            >
              <input
                type="radio"
                name="skill-post-type"
                value="learn"
                checked={type === 'learn'}
                onChange={() => setType('learn')}
                disabled={submitting}
              />
              <span className="skill-type-option__content">
                <span className="skill-type-option__title">I want to learn this</span>
                <span className="skill-type-option__desc">Find a peer to learn from</span>
              </span>
            </label>
          </div>
          <p id="post-type-helper" className="skill-form-helper">
            Pick one. You can post the other type separately.
          </p>
        </div>

        {/* 2. Skill Title */}
        <div className="skill-form-group">
          <div className="skill-form-label-row">
            <label htmlFor="skill-new-title" className="skill-form-label">
              Skill title <span className="skill-form-required">*</span>
            </label>
            <span className="skill-form-char-count">{title.length}/80</span>
          </div>
          <input
            id="skill-new-title"
            ref={titleRef}
            type="text"
            maxLength={80}
            placeholder="e.g. Mastering Figma UI & Auto-Layout"
            className={`skill-input${fieldErrors.title ? ' has-error' : ''}`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={submitting}
            aria-describedby={fieldErrors.title ? 'title-error' : undefined}
          />
          {fieldErrors.title && (
            <p id="title-error" className="skill-form-error" role="alert">
              {fieldErrors.title}
            </p>
          )}
        </div>

        {/* 3. Category Select */}
        <div className="skill-form-group">
          <label htmlFor="skill-new-category" className="skill-form-label">
            Category <span className="skill-form-required">*</span>
          </label>
          <div className="skill-select-wrapper">
            <select
              id="skill-new-category"
              className={`skill-select${fieldErrors.category ? ' has-error' : ''}`}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={submitting}
              aria-describedby={fieldErrors.category ? 'category-error' : undefined}
            >
              {FORM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          {fieldErrors.category && (
            <p id="category-error" className="skill-form-error" role="alert">
              {fieldErrors.category}
            </p>
          )}
        </div>

        {/* 4. Skill Tags (Reusing TagInput from teammates) */}
        <div className="skill-form-group">
          <TagInput
            id="skill-new-tags"
            label="Skill tags"
            value={tags}
            onChange={setTags}
            maxTags={5}
            maxTagLength={24}
            placeholder="Add a tag and press Enter (e.g. Figma, React)..."
            helperText="Add up to 5 keywords so classmates find your skill."
            disabled={submitting}
          />
        </div>

        {/* 5. Description */}
        <div className="skill-form-group">
          <div className="skill-form-label-row">
            <label htmlFor="skill-new-desc" className="skill-form-label">
              Description <span className="skill-form-required">*</span>
            </label>
            <span className="skill-form-char-count">{description.length}/500</span>
          </div>
          <textarea
            id="skill-new-desc"
            ref={descRef}
            rows={5}
            maxLength={500}
            placeholder="Describe what you can offer or what you hope to learn..."
            className={`skill-textarea${fieldErrors.description ? ' has-error' : ''}`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={submitting}
            aria-describedby={fieldErrors.description ? 'desc-error' : undefined}
          />
          {fieldErrors.description && (
            <p id="desc-error" className="skill-form-error" role="alert">
              {fieldErrors.description}
            </p>
          )}
        </div>

        {/* 6. Availability Note */}
        <div className="skill-form-group">
          <div className="skill-form-label-row">
            <label htmlFor="skill-new-avail" className="skill-form-label">
              Availability note (optional)
            </label>
            <span className="skill-form-char-count">{availability.length}/100</span>
          </div>
          <input
            id="skill-new-avail"
            type="text"
            maxLength={100}
            placeholder="e.g. Weekday evenings after 5 PM"
            className={`skill-input${fieldErrors.availability ? ' has-error' : ''}`}
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            disabled={submitting}
            aria-describedby="avail-helper avail-error"
          />
          <p id="avail-helper" className="skill-form-helper">
            Let others know when you are typically free for a study session.
          </p>
          {fieldErrors.availability && (
            <p id="avail-error" className="skill-form-error" role="alert">
              {fieldErrors.availability}
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="skill-form-actions">
          <Link to="/skills" className="skill-btn skill-btn--secondary">
            Cancel
          </Link>
          <button
            type="submit"
            className="skill-btn skill-btn--primary"
            disabled={submitting}
          >
            {submitting ? 'Posting...' : 'Post'}
          </button>
        </div>
      </form>

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
}
