import React, { useRef, useState } from 'react';

export default function RequirementComposer({ onPost, onCancel, submitting = false, error = '' }) {
  const [description, setDescription] = useState('');
  const composerRef = useRef(null);

  const handleSubmit = (event) => {
    event.preventDefault();
    const text = description.trim();
    if (!text || submitting) {
      composerRef.current?.focus();
      return;
    }
    onPost({ type: 'team_request', description: text });
  };

  return (
    <form className="composer-card" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor="requirement-description">
        Team requirement description
      </label>
      <textarea
        id="requirement-description"
        ref={composerRef}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="What are you building, and what help do you need?"
        rows={4}
        maxLength={1000}
        disabled={submitting}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'requirement-submit-error' : undefined}
        required
      />
      <div className="composer-actions">
        {onCancel && (
          <button
            className="composer-cancel"
            type="button"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>
        )}
        <button className="publish-button" type="submit" disabled={submitting}>
          <span>{submitting ? 'Posting…' : 'Post requirement'}</span>
        </button>
      </div>
    </form>
  );
}
