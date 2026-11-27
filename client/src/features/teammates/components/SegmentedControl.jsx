import React, { useRef } from 'react';

export default function SegmentedControl({
  id,
  name,
  label,
  options = [],
  value,
  onChange,
  disabled = false,
  error,
}) {
  const containerRef = useRef(null);

  const handleKeyDown = (e, index) => {
    if (disabled || options.length === 0) return;

    let nextIndex = index;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIndex = (index + 1) % options.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIndex = (index - 1 + options.length) % options.length;
    }

    if (nextIndex !== index) {
      const nextOption = options[nextIndex];
      onChange(nextOption.value);
      const buttons = containerRef.current?.querySelectorAll('[role="radio"]');
      buttons?.[nextIndex]?.focus();
    }
  };

  return (
    <div
      ref={containerRef}
      id={id}
      role="radiogroup"
      aria-label={label}
      aria-invalid={error ? 'true' : undefined}
      className={`team-segmented-control${error ? ' has-error' : ''}${disabled ? ' is-disabled' : ''}`}
    >
      {options.map((option, index) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            name={name}
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            disabled={disabled}
            className={`team-segment-btn${isSelected ? ' is-selected' : ''}`}
            onClick={() => !disabled && onChange(option.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            {option.icon && <span className="team-segment-icon">{option.icon}</span>}
            <span className="team-segment-label">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

