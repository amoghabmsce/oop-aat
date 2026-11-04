import React, { useEffect, useRef } from 'react';

export default function CopilotWidget({ open, onClose, triggerRef }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const closeButton = panelRef.current?.querySelector('button');
    closeButton?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, triggerRef]);

  return (
    <aside className="profile-copilot">
      {open ? (
        <div
          ref={panelRef}
          className="profile-copilot-panel"
          id="campus-copilot-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="campus-copilot-title"
        >
          <div className="profile-copilot-heading">
            <h2 id="campus-copilot-title">Campus Copilot</h2>
            <button
              type="button"
              aria-label="Close Campus Copilot"
              onClick={() => {
                onClose();
                triggerRef.current?.focus();
              }}
            >
              Close
            </button>
          </div>
          <p>Campus Copilot will be available in a future release.</p>
        </div>
      ) : null}
    </aside>
  );
}
