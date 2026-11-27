import React, { useState } from 'react';

export default function MessageDialog({
  isOpen,
  onClose,
  hostName = 'Team Lead',
  onSent,
}) {
  const [message, setMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSent) {
      onSent(message || 'Inquiry message');
    }
    setMessage('');
    onClose();
  };

  return (
    <div
      className="team-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="msg-dialog-title"
      onClick={onClose}
    >
      <div
        className="team-modal-dialog team-dialog-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="team-modal-header">
          <div>
            <h2 id="msg-dialog-title" className="team-modal-title">
              Message {hostName}
            </h2>
            <p className="team-dialog-sub">
              Ask questions about required commitments, flight stacks, or schedule.
            </p>
          </div>
          <button
            type="button"
            className="team-modal-close-btn"
            onClick={onClose}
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
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="team-modal-form">
          <div className="team-form-group">
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`Hi ${hostName}, I'm interested in collaborating on this project. Could you share more about the timeline?`}
              className="team-form-textarea"
            />
          </div>

          <div className="team-modal-actions">
            <button
              type="button"
              className="team-btn-secondary"
              onClick={onClose}
            >
              Close
            </button>
            <button type="submit" className="team-btn-primary">
              Send Message
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
