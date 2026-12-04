import React from 'react';
import TagInput from '../../../components/TagInput.jsx';

export default function RoleRowsEditor({
  id = 'roles-editor',
  roles = [],
  onChange,
  disabled = false,
  error,
  maxRoles = 5,
}) {
  const handleAddRole = () => {
    if (disabled || roles.length >= maxRoles) return;
    onChange([...roles, { name: '', skills: [] }]);
  };

  const handleRemoveRole = (index) => {
    if (disabled) return;
    onChange(roles.filter((_, idx) => idx !== index));
  };

  const handleNameChange = (index, nameValue) => {
    const updated = roles.map((r, idx) =>
      idx === index ? { ...r, name: nameValue.slice(0, 24) } : r
    );
    onChange(updated);
  };

  const handleSkillsChange = (index, skillsValue) => {
    const updated = roles.map((r, idx) =>
      idx === index ? { ...r, skills: skillsValue.slice(0, 5) } : r
    );
    onChange(updated);
  };

  return (
    <div id={id} className={`team-roles-editor${error ? ' has-error' : ''}`}>
      <div className="team-roles-list">
        {roles.map((role, idx) => (
          <div key={idx} className="team-role-row-card">
            <div className="team-role-row-header">
              <span className="team-role-row-title">Role #{idx + 1}</span>
              <button
                type="button"
                className="team-role-remove-btn"
                onClick={() => handleRemoveRole(idx)}
                disabled={disabled}
                aria-label={`Remove role ${idx + 1}${role.name ? ` (${role.name})` : ''}`}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
                <span>Remove</span>
              </button>
            </div>

            <div className="team-role-row-body">
              <div className="team-form-field">
                <div className="team-field-label-row">
                  <label htmlFor={`${id}-role-name-${idx}`} className="team-field-label">
                    Role Title
                  </label>
                  <span className="team-field-counter">
                    {(role.name || '').length}/24
                  </span>
                </div>
                <input
                  id={`${id}-role-name-${idx}`}
                  type="text"
                  maxLength={24}
                  placeholder="e.g. Frontend Engineer, UI Designer"
                  value={role.name || ''}
                  onChange={(e) => handleNameChange(idx, e.target.value)}
                  disabled={disabled}
                  className="team-text-input"
                />
              </div>

              <div className="team-role-skills-wrap">
                <TagInput
                  id={`${id}-role-skills-${idx}`}
                  label="Role-specific Skills"
                  placeholder="e.g. React, Tailwind (press Enter)"
                  value={role.skills || []}
                  onChange={(skills) => handleSkillsChange(idx, skills)}
                  maxTags={5}
                  maxTagLength={24}
                  disabled={disabled}
                  helperText="Up to 5 skills required for this specific role."
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {roles.length < maxRoles && (
        <button
          type="button"
          onClick={handleAddRole}
          disabled={disabled}
          className="team-role-add-btn"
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
          <span>Add Open Role ({roles.length}/{maxRoles})</span>
        </button>
      )}

      {error && (
        <p className="team-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

