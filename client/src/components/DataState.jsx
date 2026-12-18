import React from 'react';

export function DataState({ loading, error, empty, emptyMessage = 'No records found.', onRetry, children }) {
  if (loading) {
    return (
      <div className="dbms-card" role="status" aria-label="Loading data">
        <div className="skeleton-line" />
        <div className="skeleton-line" />
        <div className="skeleton-line" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="dbms-card" role="alert">
        <p className="text-body">{error}</p>
        {onRetry && (
          <div>
            <button type="button" className="dbms-btn dbms-btn--secondary" onClick={onRetry}>
              Retry
            </button>
          </div>
        )}
      </div>
    );
  }

  if (empty) {
    return <div className="dbms-empty text-body">{emptyMessage}</div>;
  }

  return children;
}
