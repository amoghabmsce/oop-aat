import React from 'react';

export default function NumberStepper({
  id,
  value = 4,
  onChange,
  min = 2,
  max = 10,
  step = 1,
  disabled = false,
  error,
  'aria-describedby': describedBy,
  helperText = 'including you',
}) {
  const numValue = Number(value) || min;

  const handleDecrement = () => {
    if (disabled || numValue <= min) return;
    onChange(Math.max(min, numValue - step));
  };

  const handleIncrement = () => {
    if (disabled || numValue >= max) return;
    onChange(Math.min(max, numValue + step));
  };

  const handleInputChange = (e) => {
    const val = parseInt(e.target.value, 10);
    if (isNaN(val)) return;
    onChange(Math.min(max, Math.max(min, val)));
  };

  return (
    <div className="team-stepper-container">
      <div className={`team-stepper-wrap${error ? ' has-error' : ''}${disabled ? ' is-disabled' : ''}`}>
        <button
          type="button"
          className="team-stepper-btn"
          aria-label="Decrease team size"
          disabled={disabled || numValue <= min}
          onClick={handleDecrement}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
          </svg>
        </button>

        <div className="team-stepper-display">
          <input
            id={id}
            type="number"
            min={min}
            max={max}
            value={numValue}
            onChange={handleInputChange}
            disabled={disabled}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={describedBy}
            className="team-stepper-input"
          />
          <span className="team-stepper-unit">members</span>
        </div>

        <button
          type="button"
          className="team-stepper-btn"
          aria-label="Increase team size"
          disabled={disabled || numValue >= max}
          onClick={handleIncrement}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>
      {helperText && <span className="team-stepper-helper">{helperText}</span>}
    </div>
  );
}

