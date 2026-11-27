import React, { useState } from 'react';

export default function TagInput({
  label,
  tags,
  onChange,
  disabled,
  error,
  id,
  max = 10,
}) {
  const [value, setValue] = useState('');
  const errorId = `${id}-error`;

  const addTag = () => {
    const tag = value.trim().replace(/<[^>]*>/g, '');
    if (!tag) {
      setValue('');
      return;
    }
    if (tag.length > 24) return;
    if (tags.length >= max) return;
    if (!tags.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
      onChange([...tags, tag]);
    }
    setValue('');
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTag();
    } else if (event.key === 'Backspace' && !value && tags.length) {
      onChange(tags.slice(0, -1));
    }
  };

  return (
    <div className="profile-field">
      <label htmlFor={id}>{label}</label>
      <div className="profile-tag-input">
        <ul className="profile-tag-list" aria-label={`${label} tags`}>
          {tags.map((tag) => (
            <li className="profile-edit-tag" key={tag}>
              <span>{tag}</span>
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                disabled={disabled}
                onClick={() => onChange(tags.filter((item) => item !== tag))}
              >
                ×
              </button>
            </li>
          ))}
          <li className="profile-tag-entry">
            <input
              id={id}
              value={value}
              maxLength={24}
              disabled={disabled || tags.length >= max}
              onChange={(event) => setValue(event.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={addTag}
              aria-describedby={error ? errorId : undefined}
              aria-invalid={Boolean(error)}
              placeholder={tags.length >= max ? 'Tag limit reached' : 'Type and press Enter'}
            />
          </li>
        </ul>
      </div>
      <div className="profile-field-helper">
        <span>{tags.length}/{max}</span>
        {error && <span className="profile-field-error" id={errorId}>{error}</span>}
      </div>
    </div>
  );
}
