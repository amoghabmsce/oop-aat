import React, { useId, useRef, useState } from 'react';
import '../styles/tag-input.css';

export default function TagInput({
  id,
  label,
  tags,
  value,
  onChange,
  max,
  maxTags,
  maxTagLength = 24,
  placeholder = 'Type a tag and press Enter...',
  helperText = '',
  error = '',
  disabled = false,
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;

  const items = Array.isArray(value) ? value : Array.isArray(tags) ? tags : [];
  const limit = maxTags ?? max ?? 10;

  const [draft, setDraft] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const inputRef = useRef(null);
  const chipRefs = useRef([]);

  const addTagsFromText = (rawText) => {
    if (disabled) return;
    const candidates = rawText
      .split(',')
      .map((part) => part.trim().slice(0, maxTagLength))
      .filter(Boolean);

    if (candidates.length === 0) return;

    const next = [...items];
    const added = [];
    for (const candidate of candidates) {
      if (next.length >= limit) break;
      const duplicate = next.some((t) => t.toLowerCase() === candidate.toLowerCase());
      if (!duplicate) {
        next.push(candidate);
        added.push(candidate);
      }
    }

    if (added.length > 0) {
      onChange?.(next);
      setAnnouncement(
        next.length >= limit
          ? `Added ${added.join(', ')}. Maximum of ${limit} tags reached.`
          : `Added ${added.join(', ')}.`
      );
    } else if (next.length >= limit) {
      setAnnouncement(`Maximum of ${limit} tags reached.`);
    }
    setDraft('');
  };

  const removeTagAt = (idx, focusInput = false) => {
    if (disabled) return;
    const removed = items[idx];
    const next = items.filter((_, i) => i !== idx);
    onChange?.(next);
    if (removed) {
      setAnnouncement(`Removed ${removed}.`);
    }
    if (focusInput) {
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ',') {
      if (draft.trim()) {
        e.preventDefault();
        addTagsFromText(draft);
      } else if (e.key === ',') {
        e.preventDefault();
      }
    } else if (e.key === 'Backspace' && !draft && items.length > 0) {
      e.preventDefault();
      const lastBtn = chipRefs.current[items.length - 1];
      if (lastBtn) {
        lastBtn.focus();
      }
    }
  };

  const handlePaste = (e) => {
    if (disabled) return;
    const text = e.clipboardData?.getData('text');
    if (text && text.includes(',')) {
      e.preventDefault();
      addTagsFromText(text);
    }
  };

  const describedBy = [
    helperText ? helperId : null,
    error ? errorId : null,
  ]
    .filter(Boolean)
    .join(' ') || undefined;

  const atLimit = items.length >= limit;

  return (
    <div className="cc-tag-field">
      <div className="cc-tag-field__header">
        {label && (
          <label htmlFor={inputId} className="cc-tag-field__label">
            {label}
          </label>
        )}
        <span className="cc-tag-field__count" aria-live="off">
          {items.length} of {limit}
        </span>
      </div>

      <div
        className={`cc-tag-field__box${error ? ' has-error' : ''}${disabled ? ' is-disabled' : ''}`}
        onClick={() => {
          if (!disabled) inputRef.current?.focus();
        }}
      >
        {items.map((tag, idx) => (
          <span key={`${tag}-${idx}`} className="cc-tag-chip">
            <span className="cc-tag-chip__label">{tag}</span>
            <button
              ref={(el) => {
                chipRefs.current[idx] = el;
              }}
              type="button"
              className="cc-tag-chip__remove"
              aria-label={`Remove ${tag}`}
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation();
                removeTagAt(idx, true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' || e.key === 'Delete') {
                  e.preventDefault();
                  removeTagAt(idx, true);
                }
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </span>
        ))}

        {!atLimit && (
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            className="cc-tag-field__input"
            value={draft}
            disabled={disabled}
            placeholder={items.length > 0 ? 'Add more...' : placeholder}
            aria-describedby={describedBy}
            aria-invalid={error ? 'true' : undefined}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onBlur={() => {
              if (draft.trim()) addTagsFromText(draft);
            }}
          />
        )}
      </div>

      {helperText && (
        <p id={helperId} className="cc-tag-field__helper">
          {helperText}
        </p>
      )}
      {error && (
        <p id={errorId} className="cc-tag-field__error" role="alert">
          {error}
        </p>
      )}

      <div className="cc-tag-field__sr-only" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
