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
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="presentation"
      data-figma-component="UnsavedChangesModal"
      data-figma-variant="dialog"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      {/* Backdrop */}
      <div
        onClick={onKeepEditing}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(23, 76, 73, 0.45)',
          backdropFilter: 'blur(4px)',
        }}
      />

      {/* Modal Dialog Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="unsaved-modal-title"
        aria-describedby="unsaved-modal-desc"
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: '420px',
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          padding: '24px',
          border: '1px solid #D2DFDA',
          boxShadow: '0 20px 40px -15px rgba(23, 76, 73, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          fontFamily: "'Inter', sans-serif",
        }}
      >
        {/* Warning Icon Badge */}
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FECACA',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#DC2626',
          }}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>

        {/* Copy */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <h3
            id="unsaved-modal-title"
            style={{
              fontFamily: "'Lora', Georgia, serif",
              fontSize: '20px',
              fontWeight: 700,
              color: '#174C49',
              margin: 0,
            }}
          >
            {title}
          </h3>
          <p
            id="unsaved-modal-desc"
            style={{
              fontSize: '14px',
              color: '#5B7270',
              lineHeight: 1.5,
              margin: 0,
            }}
          >
            {message}
          </p>
        </div>

        {/* Actions Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '10px',
            paddingTop: '12px',
            borderTop: '1px solid #D2DFDA',
          }}
        >
          <button
            type="button"
            onClick={onDiscard}
            style={{
              height: '44px',
              padding: '0 16px',
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: 500,
              color: '#DC2626',
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              cursor: 'pointer',
            }}
          >
            Discard
          </button>
          <button
            type="button"
            onClick={onKeepEditing}
            autoFocus
            style={{
              height: '44px',
              padding: '0 20px',
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: 500,
              color: '#FFFFFF',
              backgroundColor: '#16766D',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(22, 118, 109, 0.2)',
            }}
          >
            Keep editing
          </button>
        </div>
      </div>
    </div>
  );
}
