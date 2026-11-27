import React, { useEffect, useRef } from 'react';
import { useState } from 'react';
import RequirementComposer from './RequirementComposer.jsx';
import { NavigationIcon } from '../constants/navigation.js';

export default function PostRequirementModal({ open, onClose, onPost }) {
  const closeButtonRef = useRef(null);
  const dialogRef = useRef(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return undefined;

    const previousFocus = document.activeElement;
    closeButtonRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }

      if (event.key === 'Tab') {
        const focusable = dialogRef.current?.querySelectorAll(
          'button:not([disabled]), textarea:not([disabled]), input:not([disabled]), a[href]'
        );
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const handlePost = async (post) => {
    setSubmitting(true);
    setError('');
    try {
      await onPost(post);
      onClose();
    } catch (postError) {
      setError(postError.message || 'Unable to post this requirement. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="home-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        className="home-requirement-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="requirement-modal-title"
        aria-describedby="requirement-modal-description"
      >
        <header className="home-modal-heading">
          <div>
            <h2 id="requirement-modal-title">Post a requirement</h2>
            <p id="requirement-modal-description">
              Describe the team help you need and share it with your campus community.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            className="home-modal-close"
            type="button"
            aria-label="Close post requirement"
            onClick={onClose}
          >
            <NavigationIcon name="close" />
          </button>
        </header>
        <RequirementComposer
          onPost={handlePost}
          onCancel={onClose}
          submitting={submitting}
          error={error}
        />
        {error && <p id="requirement-submit-error" className="requirement-submit-error" role="alert">{error}</p>}
      </section>
    </div>
  );
}
