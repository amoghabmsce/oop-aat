import React, { useState, useRef } from 'react';

export default function BulletinComposer({ onPost }) {
  const [draft, setDraft] = useState('');
  const [postType, setPostType] = useState('Team Request');
  const composerRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) {
      composerRef.current?.focus();
      return;
    }

    if (onPost) {
      onPost({
        type: postType,
        body: text,
      });
    }

    setDraft('');
  };

  return (
    <form className="composer-card" onSubmit={handleSubmit}>
      <div className="composer-heading">
        <span className="composer-icon">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m22 2-7 20-4-9-9-4ZM22 2 11 13" />
          </svg>
        </span>
        <div>
          <h2>Post a bulletin update</h2>
          <p>Ask for help, find a study partner, or share what you know.</p>
        </div>
      </div>

      <textarea
        ref={composerRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Need a quick partner, study session, or help? Say it here..."
        rows={2}
      />

      <div className="composer-footer">
        <div className="type-switch" role="group" aria-label="Bulletin type">
          <button
            type="button"
            className={postType === 'Team Request' ? 'selected' : ''}
            onClick={() => setPostType('Team Request')}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            Team Request
          </button>
          <button
            type="button"
            className={postType === 'Skill Share' ? 'selected' : ''}
            onClick={() => setPostType('Skill Share')}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5Z" />
              <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5Z" />
            </svg>
            Skill Share
          </button>
        </div>

        <button className="publish-button" type="submit">
          <span>Post bulletin</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m22 2-7 20-4-9-9-4ZM22 2 11 13" />
          </svg>
        </button>
      </div>
    </form>
  );
}

