import React from 'react';

export default function DateField({
  id,
  name,
  value = '',
  onChange,
  min,
  max,
  disabled = false,
  error,
  'aria-describedby': describedBy,
  required = false,
  placeholder,
}) {
  return (
    <div className={`team-date-field-wrap${error ? ' has-error' : ''}${disabled ? ' is-disabled' : ''}`}>
      <input
        type="date"
        id={id}
        name={name}
        value={value}
        min={min}
        max={max}
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        className="team-date-input"
      />
    </div>
  );
}

