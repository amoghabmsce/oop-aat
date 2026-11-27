import React, { useEffect, useRef, useState } from 'react';
import TeamRequirementForm from './TeamRequirementForm.jsx';
import ConfirmModal from './ConfirmModal.jsx';

export default function PostRequirementModal({ isOpen, onClose, onSuccess, initialData = {} }) {
  const modalRef = useRef(null);
  const previouslyFocusedRef = useRef(null);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  // Focus trap & focus restore
  useEffect(() => {
    if (isOpen) {
      previouslyFocusedRef.current = document.activeElement;

      // Lock body scroll while modal is active
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      // Focus first interactive element or close button
      const timer = setTimeout(() => {
        if (modalRef.current) {
          const focusable = modalRef.current.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          );
          if (focusable.length > 0) {
            focusable[0].focus();
          }
        }
      }, 50);

      return () => {
        clearTimeout(timer);
        document.body.style.overflow = originalOverflow;
        if (previouslyFocusedRef.current && typeof previouslyFocusedRef.current.focus === 'function') {
          previouslyFocusedRef.current.focus();
        }
      };
    }
  }, [isOpen]);

  // Handle Tab key trapping
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      handleAttemptClose();
      return;
    }

    if (e.key === 'Tab' && modalRef.current) {
      const focusables = modalRef.current.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;

      const firstEl = focusables[0];
      const lastEl = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    }
  };

  const handleAttemptClose = () => {
    // Check if the form has unsaved edits
    const formEl = modalRef.current?.querySelector('form');
    if (formEl) {
      const titleInput = formEl.querySelector('#team-form-title');
      const descInput = formEl.querySelector('#team-form-description');
      const hasContent = (titleInput?.value || '').trim() || (descInput?.value || '').trim();
      if (hasContent) {
        setShowDiscardConfirm(true);
        return;
      }
    }
    onClose();
  };

  const handleConfirmDiscard = () => {
    setShowDiscardConfirm(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="team-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-modal-title"
      onClick={handleAttemptClose}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={modalRef}
        className="team-modal-dialog team-modal-dialog-large"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="team-modal-header">
          <div>
            <span className="team-modal-eyebrow">NEW LISTING</span>
            <h2 id="post-modal-title" className="team-modal-title">
              Post Team Requirement
            </h2>
          </div>
          <button
            type="button"
            className="team-modal-close-btn"
            onClick={handleAttemptClose}
            aria-label="Close dialog"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="team-modal-body">
          <TeamRequirementForm
            isModal={true}
            initialData={initialData}
            onCancel={handleAttemptClose}
            onSuccess={(data) => {
              if (onSuccess) onSuccess(data);
              onClose();
            }}
          />
        </div>
      </div>

      <ConfirmModal
        open={showDiscardConfirm}
        title="Discard Unsaved Listing?"
        message="You have unsaved changes in this requirement form. If you close now, all your edits will be lost."
        confirmLabel="Discard Listing"
        cancelLabel="Keep Editing"
        danger={true}
        onConfirm={handleConfirmDiscard}
        onCancel={() => setShowDiscardConfirm(false)}
      />
    </div>
  );
}
