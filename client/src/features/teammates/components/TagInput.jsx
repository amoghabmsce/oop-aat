import React, { useState } from 'react';

export default function TagInput({
  id,
  label,
  value = [],
  onChange,
  maxTags = 10,
  maxTagLength = 24,
  placeholder = 'Add tag and press Enter...',
  helperText,
  error,
  disabled = false,
}) {
  const [inputValue, setInputValue] = useState('');

  const addTag = (raw) => {
    const trimmed = raw.trim().replace(/^,+|,+$/g, '');
    if (!trimmed) return;
    if (trimmed.length > maxTagLength) return;
    if (value.length >= maxTags) return;

    const lower = trimmed.toLowerCase();
    if (value.some((t) => t.toLowerCase() === lower)) {
      setInputValue('');
      return;
    }

    onChange([...value, trimmed]);
    setInputValue('');
  };

  const removeTag = (indexToRemove) => {
    if (disabled) return;
    onChange(value.filter((_, idx) => idx !== indexToRemove));
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      e.stopPropagation();
      addTag(inputValue);
    } else if (e.key === 'Backspace' && !inputValue && value.length > 0) {
      e.preventDefault();
      removeTag(value.length - 1);
    }
  };

  return (
    <div className="team-field-group">
      <div className="team-field-label-row">
        <label htmlFor={id} className="team-field-label">
          {label}
        </label>
        <span className="team-field-counter">
          {value.length}/{maxTags}
        </span>
      </div>

      <div
        className={`team-tag-input-container${error ? ' has-error' : ''}${
          disabled ? ' is-disabled' : ''
        }`}
      >
        <div className="team-tags-list">
          {value.map((tag, index) => (
            <span key={tag} className="team-input-chip">
              <span className="team-chip-text">{tag}</span>
              <button
                type="button"
                className="team-chip-remove"
                aria-label={`Remove ${tag}`}
                onClick={() => removeTag(index)}
                disabled={disabled}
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
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </span>
          ))}

          {value.length < maxTags && (
            <input
              id={id}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={() => addTag(inputValue)}
              placeholder={value.length === 0 ? placeholder : 'Add more...'}
              disabled={disabled}
              className="team-tag-inner-input"
              aria-describedby={
                error ? `${id}-error` : helperText ? `${id}-helper` : undefined
              }
            />
          )}
        </div>
      </div>

      {helperText && !error && (
        <span id={`${id}-helper`} className="team-field-helper">
          {helperText}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} className="team-field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
