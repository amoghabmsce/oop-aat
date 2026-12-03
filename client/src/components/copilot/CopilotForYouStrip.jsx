import React from 'react';
import CopilotResultCard from './CopilotResultCard.jsx';

export default function CopilotForYouStrip({
  items,
  loading,
  refreshing,
  error,
  rateLimited,
  onRefresh,
  onRetry,
  onDismiss,
}) {
  // Hide empty strip when loaded with zero items and no error
  if (!loading && !error && (!items || items.length === 0)) {
    return null;
  }

  return (
    <section className="copilot-foryou-strip" aria-labelledby="copilot-foryou-heading">
      <div className="copilot-foryou-header">
        <div>
          <h2 id="copilot-foryou-heading" className="text-section-heading">
            For you
          </h2>
          <p className="text-meta">Recommended from your skills and interests</p>
        </div>

        <button
          type="button"
          className="copilot-foryou-refresh text-small"
          onClick={onRefresh}
          disabled={loading || refreshing || rateLimited}
          aria-label="Refresh suggestions"
        >
          <svg
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.19" />
          </svg>
          <span>{refreshing ? 'Refreshing…' : 'Refresh'}</span>
        </button>
      </div>

      {error && (
        <div className="copilot-status-banner is-warning" role="status">
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>{error}</span>
          {!rateLimited && (
            <button
              type="button"
              className="copilot-inline-action text-small"
              onClick={onRetry}
            >
              Retry
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="copilot-foryou-grid" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <div key={n} className="copilot-result-card copilot-skeleton-card">
              <div className="copilot-skeleton-line is-short" />
              <div className="copilot-skeleton-line" />
              <div className="copilot-skeleton-line is-short" />
            </div>
          ))}
        </div>
      ) : (
        <div className="copilot-foryou-grid">
          {items.map((item) => (
            <CopilotResultCard
              key={`${item.kind}:${item.id}`}
              item={item}
              onDismiss={onDismiss}
            />
          ))}
        </div>
      )}
    </section>
  );
}
