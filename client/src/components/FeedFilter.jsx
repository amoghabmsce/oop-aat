import React from 'react';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'team_request', label: 'Team request' },
  { value: 'skill_share', label: 'Skill share' },
];

export default function FeedFilter({ value, onChange }) {
  return (
    <div className="home-feed-filters" role="group" aria-label="Filter campus feed">
      {FILTERS.map((filter) => (
        <button
          key={filter.value}
          type="button"
          className={value === filter.value ? 'is-selected' : ''}
          aria-pressed={value === filter.value}
          onClick={() => onChange(filter.value)}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}
