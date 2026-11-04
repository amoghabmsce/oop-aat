import React, { useState, useEffect, useRef } from 'react';
import Avatar from '../../../components/Avatar.jsx';
import InlineAlert from '../../../components/InlineAlert.jsx';
import { createSkillSession } from '../api.js';
import { getErrorMessage } from '../constants.js';

export default function SessionModal({ open, request, onClose, onSuccess }) {
  const dialogRef = useRef(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [place, setPlace] = useState('');
  const [notes, setNotes] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [conflictWarning, setConflictWarning] = useState(false);

  // Compute minimum selectable date (today in local YYYY-MM-DD)
  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (open && request) {
      setTitle(request.postTitle ? `${request.postTitle} Session` : 'Skill Session');
      // Default to tomorrow or today
      const d = new Date();
      d.setDate(d.getDate() + 1);
      setDate(d.toISOString().split('T')[0]);
      setStartTime('10:00');
      setEndTime('11:00');
      setPlace('');
      setNotes('');
      setFieldErrors({});
      setApiError(null);
      setConflictWarning(false);
      setSubmitting(false);
    }
  }, [open, request]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      if (dialog.open) {
        dialog.close();
      }
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e) => {
      e.preventDefault();
      if (!submitting) onClose();
    };

    dialog.addEventListener('cancel', handleCancel);
    return () => dialog.removeEventListener('cancel', handleCancel);
  }, [onClose, submitting]);

  const validate = () => {
    const errs = {};
    if (!title.trim()) {
      errs.title = 'Title is required';
    } else if (title.trim().length > 60) {
      errs.title = 'Title must be 60 characters or less';
    }

    if (!date) {
      errs.date = 'Date is required';
    } else if (date < todayStr) {
      errs.date = 'Date cannot be in the past';
    }

    if (!startTime) {
      errs.startTime = 'Start time is required';
    }
    if (!endTime) {
      errs.endTime = 'End time is required';
    }

    if (date && startTime && endTime) {
      const startIso = new Date(`${date}T${startTime}:00`).toISOString();
      const endIso = new Date(`${date}T${endTime}:00`).toISOString();
      if (new Date(endIso) <= new Date(startIso)) {
        errs.endTime = 'End time must be after start time';
      }
    }

    if (!place.trim()) {
      errs.place = 'Place is required';
    } else if (place.trim().length > 80) {
      errs.place = 'Place must be 80 characters or less';
    }

    if (notes.length > 200) {
      errs.notes = 'Notes must be 200 characters or less';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate() || submitting || !request) return;

    try {
      setSubmitting(true);
      setApiError(null);
      setConflictWarning(false);

      const startIso = new Date(`${date}T${startTime}:00`).toISOString();
      const endIso = new Date(`${date}T${endTime}:00`).toISOString();

      const res = await createSkillSession({
        requestId: request.id,
        title: title.trim(),
        startAt: startIso,
        endAt: endIso,
        place: place.trim(),
        notes: notes.trim() || undefined,
      });

      if (res.conflict) {
        setConflictWarning(true);
      }

      onSuccess?.(res.session, res.conflict);
      onClose();
    } catch (err) {
      setApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (!request) return null;

  return (
    <dialog
      ref={dialogRef}
      className="skill-dialog skill-dialog--session"
      aria-labelledby="session-modal-title"
    >
      <div className="skill-dialog__sheet-handle" aria-hidden="true" />
      <div className="skill-dialog__content">
        <h2 id="session-modal-title" className="skill-dialog__title">
          Set up session
        </h2>

        {/* Participants Row */}
        <div className="skill-session__participants-row">
          <div className="skill-session__participant">
            <Avatar
              src={request.from?.avatar}
              name={request.from?.name || 'User'}
              className="skill-session__avatar"
            />
            <span className="skill-session__pname">{request.from?.name}</span>
          </div>
          <span className="skill-session__connector" aria-hidden="true">
            &
          </span>
          <div className="skill-session__participant">
            <Avatar
              src={request.to?.avatar}
              name={request.to?.name || 'User'}
              className="skill-session__avatar"
            />
            <span className="skill-session__pname">{request.to?.name}</span>
          </div>
        </div>

        {apiError && (
          <div className="skill-dialog__alert">
            <InlineAlert
              variant="error"
              message={getErrorMessage(apiError)}
              action={{ label: 'Retry', onClick: handleSubmit }}
            />
          </div>
        )}

        {conflictWarning && (
          <div className="skill-dialog__alert">
            <InlineAlert
              variant="warning"
              message="You already have a session at this time."
            />
          </div>
        )}

        <form onSubmit={handleSubmit} className="skill-dialog__form" noValidate>
          {/* Title */}
          <div className="skill-form-group">
            <div className="skill-form-label-row">
              <label htmlFor="session-title" className="skill-form-label">
                Session title
              </label>
              <span className="skill-form-char-count">{title.length}/60</span>
            </div>
            <input
              id="session-title"
              type="text"
              className={`skill-input${fieldErrors.title ? ' has-error' : ''}`}
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={submitting}
              aria-describedby={fieldErrors.title ? 'session-title-err' : undefined}
            />
            {fieldErrors.title && (
              <p id="session-title-err" className="skill-form-error" role="alert">
                {fieldErrors.title}
              </p>
            )}
          </div>

          {/* Date, Start, End */}
          <div className="skill-form-grid-3">
            <div className="skill-form-group">
              <label htmlFor="session-date" className="skill-form-label">
                Date
              </label>
              <input
                id="session-date"
                type="date"
                min={todayStr}
                className={`skill-input${fieldErrors.date ? ' has-error' : ''}`}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={submitting}
                aria-describedby={fieldErrors.date ? 'session-date-err' : undefined}
              />
              {fieldErrors.date && (
                <p id="session-date-err" className="skill-form-error" role="alert">
                  {fieldErrors.date}
                </p>
              )}
            </div>

            <div className="skill-form-group">
              <label htmlFor="session-start" className="skill-form-label">
                Start time
              </label>
              <input
                id="session-start"
                type="time"
                className={`skill-input${fieldErrors.startTime ? ' has-error' : ''}`}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                disabled={submitting}
                aria-describedby={fieldErrors.startTime ? 'session-start-err' : undefined}
              />
              {fieldErrors.startTime && (
                <p id="session-start-err" className="skill-form-error" role="alert">
                  {fieldErrors.startTime}
                </p>
              )}
            </div>

            <div className="skill-form-group">
              <label htmlFor="session-end" className="skill-form-label">
                End time
              </label>
              <input
                id="session-end"
                type="time"
                className={`skill-input${fieldErrors.endTime ? ' has-error' : ''}`}
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                disabled={submitting}
                aria-describedby={fieldErrors.endTime ? 'session-end-err' : undefined}
              />
              {fieldErrors.endTime && (
                <p id="session-end-err" className="skill-form-error" role="alert">
                  {fieldErrors.endTime}
                </p>
              )}
            </div>
          </div>

          {/* Place */}
          <div className="skill-form-group">
            <div className="skill-form-label-row">
              <label htmlFor="session-place" className="skill-form-label">
                Where will you meet?
              </label>
              <span className="skill-form-char-count">{place.length}/80</span>
            </div>
            <input
              id="session-place"
              type="text"
              placeholder="e.g. Library 2nd Floor Study Room"
              className={`skill-input${fieldErrors.place ? ' has-error' : ''}`}
              maxLength={80}
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              disabled={submitting}
              aria-describedby="session-place-helper session-place-err"
            />
            <p id="session-place-helper" className="skill-form-helper">
              Pick a public place on campus.
            </p>
            {fieldErrors.place && (
              <p id="session-place-err" className="skill-form-error" role="alert">
                {fieldErrors.place}
              </p>
            )}
          </div>

          {/* Notes */}
          <div className="skill-form-group">
            <div className="skill-form-label-row">
              <label htmlFor="session-notes" className="skill-form-label">
                Notes (optional)
              </label>
              <span className="skill-form-char-count">{notes.length}/200</span>
            </div>
            <textarea
              id="session-notes"
              rows={2}
              maxLength={200}
              placeholder="e.g. Bring your laptop with software pre-installed."
              className="skill-textarea skill-textarea--short"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={submitting}
            />
          </div>

          {/* Text-only reminder notice */}
          <p className="skill-session__reminder-notice">
            Both of you will get reminders 24 hours and 1 hour before.
          </p>

          <div className="skill-dialog__actions">
            <button
              type="button"
              className="skill-btn skill-btn--secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="skill-btn skill-btn--primary"
              disabled={submitting}
            >
              {submitting ? 'Saving...' : 'Save session'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
