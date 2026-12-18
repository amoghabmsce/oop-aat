import React from 'react';
import { useActingAs } from '../context/ActingAsContext.jsx';

export default function Navbar({ onToggleMobileSidebar }) {
  const { students, actingStudentId, setActingStudentId } = useActingAs();

  return (
    <header className="stitch-navbar" id="site-header">
      <div className="stitch-navbar-inner">
        <button
          type="button"
          className="stitch-navbar-menu-btn"
          aria-label="Open navigation menu"
          onClick={onToggleMobileSidebar}
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <div className="stitch-navbar-actions">
          <label htmlFor="acting-as-select" className="text-label">
            Acting as:
          </label>
          <select
            id="acting-as-select"
            className="text-small"
            value={actingStudentId || ''}
            onChange={(e) => setActingStudentId(Number(e.target.value))}
            aria-label="Acting as student"
          >
            {students.length === 0 ? (
              <option value="">No students loaded</option>
            ) : (
              students.map((s) => (
                <option key={s.student_id} value={s.student_id}>
                  {s.full_name} ({s.year_of_study})
                </option>
              ))
            )}
          </select>
        </div>
      </div>
    </header>
  );
}
