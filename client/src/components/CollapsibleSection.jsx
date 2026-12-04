import React, { useId, useState } from 'react';

export default function CollapsibleSection({
  title,
  summary = '',
  storageKey = '',
  defaultOpen = true,
  headerActions = null,
  className = '',
  children,
}) {
  const panelId = useId();
  const headingId = useId();

  const [isOpen, setIsOpen] = useState(() => {
    if (!storageKey) return defaultOpen;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === 'true') return true;
      if (saved === 'false') return false;
    } catch {
      // Ignore storage errors
    }
    return defaultOpen;
  });

  const handleToggle = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, String(next));
        } catch {
          // Ignore storage errors
        }
      }
      return next;
    });
  };

  return (
    <section
      className={`cc-collapsible ${isOpen ? 'is-open' : 'is-collapsed'} ${className}`.trim()}
      aria-labelledby={headingId}
    >
      <div className="cc-collapsible__header">
        <div className="cc-collapsible__title-wrap">
          <h2 id={headingId} className="cc-collapsible__title">
            {title}
          </h2>
          {!isOpen && summary && (
            <p className="cc-collapsible__summary">{summary}</p>
          )}
        </div>
        <div className="cc-collapsible__controls">
          {isOpen && headerActions}
          <button
            type="button"
            className="cc-collapsible__toggle"
            aria-expanded={isOpen}
            aria-controls={panelId}
            aria-label={isOpen ? `Collapse ${title}` : `Expand ${title}`}
            onClick={handleToggle}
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
              aria-hidden="true"
              className="cc-collapsible__chevron"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>
      </div>

      <div
        id={panelId}
        className="cc-collapsible__panel"
        hidden={!isOpen}
      >
        <div className="cc-collapsible__content">{children}</div>
      </div>
    </section>
  );
}
