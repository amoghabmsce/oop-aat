import React from 'react';

export default function TagList({ tags = [], label }) {
  if (!tags.length) return null;
  return (
    <ul className="profile-tag-list" aria-label={label}>
      {tags.map((tag) => <li className="profile-tag" key={tag}>{tag}</li>)}
    </ul>
  );
}
