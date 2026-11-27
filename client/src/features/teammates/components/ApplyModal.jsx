import React, { useState } from 'react';

export default function ApplyModal({
  isOpen,
  onClose,
  onSubmit,
  postTitle,
  roles = [],
  defaultRole = '',
  submitting = false,
}) {
  const normalizedRoles = (roles || [])
    .map((r) => (typeof r === 'object' && r ? r.name : String(r || '')))
    .filter(Boolean);
  const availableRoles =
    normalizedRoles.length > 0 ? normalizedRoles : ['General Contributor'];
  const [selectedRole, setSelectedRole] = useState(
    defaultRole && availableRoles.includes(defaultRole) ? defaultRole : availableRoles[0] || ''
  );
  const [intro, setIntro] = useState('');
  const [portfolio, setPortfolio] = useState('');

  // Sync selected role when defaultRole changes
  React.useEffect(() => {
    if (defaultRole && availableRoles.includes(defaultRole)) {
      setSelectedRole(defaultRole);
    } else if (availableRoles.length > 0 && !availableRoles.includes(selectedRole)) {
      setSelectedRole(availableRoles[0]);
    }
  }, [defaultRole, availableRoles]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      role: selectedRole,
      intro,
      portfolio,
    });
  };

  return (
    <div
      className="team-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-modal-title"
      onClick={onClose}
    >
      <div
        className="team-modal-dialog"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="team-modal-header">
          <div>
            <span className="team-modal-eyebrow">Join Team Request</span>
            <h2 id="apply-modal-title" className="team-modal-title">
              {postTitle || 'Apply to Team'}
            </h2>
          </div>
          <button
            type="button"
            className="team-modal-close-btn"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="team-modal-form">
          <div className="team-form-group">
            <label className="team-form-label">
              Select Role you are applying for:
            </label>
            <div className="team-role-radio-grid">
              {availableRoles.map((role) => {
                const isSelected = selectedRole === role;
                return (
                  <label
                    key={role}
                    className={`team-role-radio-item ${
                      isSelected ? 'is-selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="selected_role"
                      value={role}
                      checked={isSelected}
                      onChange={() => setSelectedRole(role)}
                      className="team-radio-input"
                    />
                    <span className="team-role-radio-text">{role}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="team-form-group">
            <label htmlFor="apply-intro" className="team-form-label">
              Quick intro & past experience:
            </label>
            <textarea
              id="apply-intro"
              rows={3}
              value={intro}
              onChange={(e) => setIntro(e.target.value)}
              placeholder="Share your relevant background or why you'd like to collaborate..."
              className="team-form-textarea"
            />
          </div>

          <div className="team-form-group">
            <label htmlFor="apply-portfolio" className="team-form-label">
              Portfolio / GitHub Link:
            </label>
            <input
              id="apply-portfolio"
              type="url"
              value={portfolio}
              onChange={(e) => setPortfolio(e.target.value)}
              placeholder="https://github.com/your-username"
              className="team-form-input"
            />
          </div>

          <div className="team-modal-actions">
            <button
              type="button"
              className="team-btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="team-btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Sending Request...' : 'Send Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
