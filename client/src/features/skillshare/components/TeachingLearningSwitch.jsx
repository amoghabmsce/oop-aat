import React, { useRef } from 'react';

const OPTIONS = [
  { value: 'teach', label: 'Teaching' },
  { value: 'learn', label: 'Learning' },
];

export default function TeachingLearningSwitch({ value = 'teach', onChange }) {
  const containerRef = useRef(null);

  const handleKeyDown = (e, index) => {
    let nextIndex = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIndex = (index + 1) % OPTIONS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIndex = (index - 1 + OPTIONS.length) % OPTIONS.length;
    }

    if (nextIndex !== null) {
      const nextOpt = OPTIONS[nextIndex];
      onChange(nextOpt.value);
      const buttons = containerRef.current?.querySelectorAll('button[role="radio"]');
      if (buttons && buttons[nextIndex]) {
        buttons[nextIndex].focus();
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className="skill-switch-group"
      role="radiogroup"
      aria-label="Filter by teaching or learning"
    >
      {OPTIONS.map((opt, index) => {
        const isSelected = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            className={`skill-switch-btn${isSelected ? ' is-selected' : ''}`}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
