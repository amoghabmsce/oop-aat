import React, { useEffect } from 'react';

/**
 * UnsavedChangesModal - Reusable dialog variant
 * Title: "Discard changes?"
 * Text: "Your edits to your profile won't be saved."
 * Buttons: "Keep editing" (primary) and "Discard" (danger)
 */
export default function UnsavedChangesModal({
  isOpen,
  title = 'Discard changes?',
  message = "Your edits to your profile won't be saved.",
  onKeepEditing,
  onDiscard,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onKeepEditing();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onKeepEditing]);

  if (!isOpen) return null;

  return (
    <div
      className="profile-modal-layer"
      role="presentation"
      data-figma-component="UnsavedChangesModal"
      data-figma-variant="dialog"
    >
      <div
        onClick={onKeepEditing}
        className="profile-modal-backdrop"
        aria-hidden="true"
      />

      <div
        className="profile-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="unsaved-modal-title"
        aria-describedby="unsaved-modal-desc"
      >
        <div>
          <h3
            id="unsaved-modal-title"
          >
            {title}
          </h3>
          <p
            id="unsaved-modal-desc"
          >
            {message}
          </p>
        </div>

        <div className="profile-modal-actions">
          <button
            type="button"
            onClick={onDiscard}
          >
            Discard
          </button>
          <button
            type="button"
            onClick={onKeepEditing}
            autoFocus
          >
            Keep editing
          </button>
        </div>
      </div>
    </div>
  );
}
