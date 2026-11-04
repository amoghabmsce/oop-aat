import React, { useRef } from 'react';
import { SKILL_CATEGORIES } from '../constants.js';

export default function CategoryChips({ selected = 'All', onSelect }) {
  const containerRef = useRef(null);

  const handleKeyDown = (e, index) => {
    let nextIndex = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIndex = (index + 1) % SKILL_CATEGORIES.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIndex = (index - 1 + SKILL_CATEGORIES.length) % SKILL_CATEGORIES.length;
    }

    if (nextIndex !== null) {
      const nextCategory = SKILL_CATEGORIES[nextIndex];
      onSelect(nextCategory);
      const buttons = containerRef.current?.querySelectorAll('button[role="radio"]');
      if (buttons && buttons[nextIndex]) {
        buttons[nextIndex].focus();
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className="skill-category-chips-scroll"
      role="radiogroup"
      aria-label="Filter by category"
    >
      {SKILL_CATEGORIES.map((category, index) => {
        const isSelected = selected === category;
        return (
          <button
            key={category}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            className={`skill-category-chip${isSelected ? ' is-selected' : ''}`}
            onClick={() => onSelect(category)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            {isSelected && (
              <span className="skill-category-chip__check" aria-hidden="true">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
            )}
            <span>{category}</span>
          </button>
        );
      })}
    </div>
  );
}
