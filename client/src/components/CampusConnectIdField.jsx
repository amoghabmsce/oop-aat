import React from 'react';

/**
 * Pure presentational Campus Connect ID input with live availability pill and suggestion chips.
 */
export default function CampusConnectIdField({
  id = 'campus-connect-id',
  label = 'Campus Connect ID',
  required = false,
  value,
  onChange,
  availability,
  disabled = false,
  error = '',
  helperText = '3-20 characters: lowercase letters, numbers, underscores and periods. This is how people find you.',
}) {
  const status = availability?.status || 'idle';
  const showStatus = status !== 'idle' && !error;
  const statusMessage = error || availability?.message || '';
  const suggestions = Array.isArray(availability?.suggestions)
    ? availability.suggestions
    : [];

  return (
    <div className="cc-id-field">
      <label htmlFor={id} className="cc-id-field__label">
        {label}
        {required && <span className="cc-id-field__req" aria-hidden="true"> *</span>}
      </label>

      <div
        className={`cc-id-field__input-wrap${
          error || status === 'taken' || status === 'invalid' || status === 'reserved'
            ? ' is-invalid'
            : status === 'available'
              ? ' is-valid'
              : ''
        }`}
      >
        <span className="cc-id-field__prefix" aria-hidden="true">@</span>
        <input
          id={id}
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={20}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value.toLowerCase())}
          placeholder="aarav_sharma"
          aria-describedby={`${id}-help ${id}-status`}
          aria-invalid={
            Boolean(error) ||
            status === 'taken' ||
            status === 'invalid' ||
            status === 'reserved'
          }
          className="cc-id-field__input"
        />
        {status === 'available' && !error && (
          <span className="cc-id-field__icon is-ok" aria-hidden="true">✓</span>
        )}
      </div>

      {(showStatus || error) && (
        <div
          id={`${id}-status`}
          role="status"
          aria-live="polite"
          className={`cc-id-field__pill is-${error ? 'invalid' : status}`}
        >
          <span>{statusMessage}</span>
        </div>
      )}

      {suggestions.length > 0 && (
        <div className="cc-id-field__suggestions" aria-label="Available suggestions">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="cc-id-field__chip"
              onClick={() => onChange(suggestion)}
              disabled={disabled}
            >
              @{suggestion}
            </button>
          ))}
        </div>
      )}

      <p id={`${id}-help`} className="cc-id-field__help">
        {helperText}
      </p>
    </div>
  );
}
