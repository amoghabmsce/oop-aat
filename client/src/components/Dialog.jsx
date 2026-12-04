import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import '../styles/dialog.css';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function Dialog({
  open,
  onClose,
  title,
  description,
  size = 'sm', // 'sm' | 'form'
  role = 'dialog', // 'dialog' | 'alertdialog'
  busy = false,
  closeOnBackdrop = true,
  showCloseButton = false,
  initialFocusRef,
  footer,
  children,
}) {
  const panelRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      if (initialFocusRef?.current && typeof initialFocusRef.current.focus === 'function') {
        initialFocusRef.current.focus();
      } else {
        const first = panelRef.current?.querySelector(FOCUSABLE_SELECTOR);
        first?.focus?.();
      }
    }, 0);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (!busy && onClose) {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
        return;
      }

      if (event.key === 'Tab' && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (prevFocus instanceof HTMLElement) {
        prevFocus.focus();
      }
    };
  }, [open, busy, onClose, initialFocusRef]);

  if (!open) return null;

  const content = (
    <div
      className="cc-dialog-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && closeOnBackdrop && !busy && onClose) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        className={`cc-dialog${size === 'form' ? ' cc-dialog--form' : ''}`}
        role={role}
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
      >
        {(title || showCloseButton) && (
          <div className="cc-dialog__header">
            {title && (
              <h2 id={titleId} className="cc-dialog__title">
                {title}
              </h2>
            )}
            {showCloseButton && (
              <button
                type="button"
                className="cc-dialog__close"
                aria-label="Close dialog"
                disabled={busy}
                onClick={onClose}
              >
                ✕
              </button>
            )}
          </div>
        )}

        <div className="cc-dialog__body">
          {description && (
            <p id={descId} className="cc-dialog__desc">
              {description}
            </p>
          )}
          {children}
        </div>

        {footer && <div className="cc-dialog__footer">{footer}</div>}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
}
