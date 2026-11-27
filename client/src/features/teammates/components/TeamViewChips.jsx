import React, { useRef } from 'react';

const OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'mine', label: 'My posts' },
  { id: 'joined', label: 'Teams I joined' },
  { id: 'drafts', label: 'Drafts' },
];

export default function TeamViewChips({ value, onChange }) {
  const radioRefs = useRef([]);

  const handleKeyDown = (e, index) => {
    let nextIndex = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (index + 1) % OPTIONS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (index - 1 + OPTIONS.length) % OPTIONS.length;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const nextOpt = OPTIONS[nextIndex];
      onChange(nextOpt.id);
      radioRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div role="radiogroup" aria-label="Filter team requests" className="team-chips-group">
      {OPTIONS.map((opt, index) => {
        const isSelected = value === opt.id;
        return (
          <button
            key={opt.id}
            ref={(el) => (radioRefs.current[index] = el)}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(opt.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`team-chip-btn${isSelected ? ' is-selected' : ''}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
