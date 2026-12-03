import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CopilotResultCard from './CopilotResultCard.jsx';
import {
  COPILOT_COMPOSER_FOOTER,
  COPILOT_COMPOSER_PLACEHOLDER,
} from '../../hooks/useCopilotChat.js';

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatCountdown(seconds) {
  const s = Math.max(0, Number(seconds || 0));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return mins > 0 ? `${mins}m ${rem}s` : `${rem}s`;
}

function deriveClientHomeFilter(msg) {
  if (msg.homeFilter) return msg.homeFilter;
  const items = msg.items || [];
  if (!items.length) return null;
  const hasTeam = items.some((i) => i.kind === 'team_post');
  const hasSkill = items.some((i) => i.kind === 'skill_post');
  let type = 'all';
  if (hasTeam && !hasSkill) type = 'team_request';
  else if (hasSkill && !hasTeam) type = 'skill_share';
  return { type };
}

export default function CopilotDrawer({
  open,
  onClose,
  triggerRef,
  chatState,
  onShowOnHome,
}) {
  const panelRef = useRef(null);
  const closeBtnRef = useRef(null);
  const messagesEndRef = useRef(null);
  const latestMsgRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const triggerRefCurrent = useRef(triggerRef);
  onCloseRef.current = onClose;
  triggerRefCurrent.current = triggerRef;
  const [expanded, setExpanded] = useState(false);

  const {
    messages,
    draft,
    maxChars,
    loading,
    loadingConversation,
    errorState,
    canRetry,
    isOffline,
    starterChips,
    shuffleStarters,
    updateDraft,
    sendMessage,
    retryLast,
    startNewChat,
    dismissCard,
  } = chatState;

  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 0);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        (triggerRefCurrent.current?.current || previousFocus)?.focus?.();
        return;
      }

      if (event.key === 'Tab') {
        const focusable = panelRef.current?.querySelectorAll(
          'button:not([disabled]), a[href], textarea:not([disabled]), input:not([disabled])'
        );
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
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
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const last = messages[messages.length - 1];
    if (last?.role === 'assistant' && !loading && latestMsgRef.current) {
      latestMsgRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages.length, loading]);

  if (!open) return null;

  const handleClose = () => {
    onClose();
    triggerRef?.current?.focus?.();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(draft);
  };

  const handleKeyDownInput = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage(draft);
    }
  };

  const isInputBlocked =
    loading || errorState?.type === 'cooldown' || errorState?.type === 'daily_limit';

  return (
    <div
      className="copilot-drawer-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <aside
        ref={panelRef}
        id="campus-copilot-panel"
        className={`copilot-drawer ${expanded ? 'is-expanded' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="campus-copilot-title"
      >
        {/* Header */}
        <header className="copilot-drawer-header">
          <div className="copilot-header-brand">
            <span className="copilot-header-icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" />
                <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
              </svg>
            </span>
            <div className="copilot-header-titles">
              <h2 id="campus-copilot-title" className="text-card-title">
                Campus Copilot
              </h2>
              <p className="text-meta">Find skills, teammates &amp; events</p>
            </div>
          </div>

          <div className="copilot-header-actions">
            <Link
              to="/copilot/history"
              className="copilot-icon-btn"
              aria-label="Chat history"
              title="Chat history"
              onClick={onClose}
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
                <path d="M12 7v5l4 2" />
              </svg>
            </Link>

            <button
              type="button"
              className="copilot-new-btn text-small"
              onClick={startNewChat}
              aria-label="Start new chat"
            >
              + New
            </button>

            <button
              type="button"
              className="copilot-icon-btn copilot-expand-btn"
              aria-label={expanded ? 'Collapse drawer' : 'Expand drawer'}
              title={expanded ? 'Collapse drawer' : 'Expand drawer'}
              onClick={() => setExpanded((prev) => !prev)}
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                {expanded ? (
                  <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" />
                ) : (
                  <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                )}
              </svg>
            </button>

            <button
              ref={closeBtnRef}
              type="button"
              className="copilot-icon-btn"
              aria-label="Close Campus Copilot"
              onClick={handleClose}
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="copilot-drawer-body">
          {isOffline && (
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
              <span>You are offline. Reconnect to search Campus Connect.</span>
            </div>
          )}

          {loadingConversation ? (
            <div className="copilot-loading-box" aria-busy="true">
              <div className="copilot-skeleton-line" />
              <div className="copilot-skeleton-line is-short" />
            </div>
          ) : messages.length === 0 ? (
            <div className="copilot-welcome">
              <div className="copilot-welcome-header">
                <span className="copilot-section-eyebrow text-badge">
                  SUGGESTED PROMPTS
                </span>
                <button
                  type="button"
                  className="copilot-shuffle-btn text-small"
                  onClick={shuffleStarters}
                >
                  Shuffle
                </button>
              </div>
              <div className="copilot-starter-chips">
                {starterChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="copilot-chip-btn text-small"
                    onClick={() => sendMessage(chip)}
                    disabled={isInputBlocked}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div
              className="copilot-messages"
              aria-live="polite"
              aria-relevant="additions"
            >
              {messages.map((msg, idx) => {
                const isLatest = idx === messages.length - 1;
                if (msg.role === 'user') {
                  return (
                    <div
                      key={msg.id}
                      ref={isLatest ? latestMsgRef : undefined}
                      className="copilot-msg-user-wrap"
                    >
                      <div className="copilot-msg-user text-small">{msg.text}</div>
                      <span className="copilot-msg-time text-meta">
                        {formatTime(msg.createdAt)} · You
                      </span>
                    </div>
                  );
                }

                const filterForHome = deriveClientHomeFilter(msg);

                return (
                  <div
                    key={msg.id}
                    ref={isLatest ? latestMsgRef : undefined}
                    className="copilot-msg-assistant-wrap"
                  >
                    <div className="copilot-assistant-header">
                      <span className="copilot-assistant-badge" aria-hidden="true">
                        <svg
                          viewBox="0 0 24 24"
                          width="14"
                          height="14"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z" />
                        </svg>
                      </span>
                      <span className="text-meta">
                        Campus Copilot{' '}
                        {msg.createdAt ? `· ${formatTime(msg.createdAt)}` : ''}
                      </span>
                    </div>

                    {msg.type === 'refusal' || msg.type === 'fallback' ? (
                      <div className="copilot-notice-box" role="status">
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
                          <line x1="12" y1="16" x2="12" y2="12" />
                          <line x1="12" y1="8" x2="12.01" y2="8" />
                        </svg>
                        <p className="text-small">{msg.text}</p>
                      </div>
                    ) : (
                      <div className="copilot-msg-assistant-card">
                        <p className="copilot-msg-summary text-small">{msg.text}</p>

                        {msg.items?.length > 0 ? (
                          <div className="copilot-cards-stack">
                            {msg.items.map((item) => (
                              <CopilotResultCard
                                key={`${item.kind}:${item.id}`}
                                item={item}
                                compact
                                onNavigate={onClose}
                                onDismiss={dismissCard}
                              />
                            ))}
                          </div>
                        ) : msg.type === 'results' ? (
                          <p className="copilot-no-results text-meta">
                            No matching campus posts or collaborators found. Try
                            broadening your search.
                          </p>
                        ) : null}

                        {msg.refineChips?.length > 0 && (
                          <div className="copilot-refine-section">
                            <span className="copilot-refine-label text-meta">
                              Refine results:
                            </span>
                            <div className="copilot-refine-chips">
                              {msg.refineChips.map((chip) => (
                                <button
                                  key={chip}
                                  type="button"
                                  className="copilot-chip-btn text-small"
                                  onClick={() => sendMessage(chip)}
                                  disabled={isInputBlocked}
                                >
                                  {chip}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {msg.items?.length > 0 && filterForHome && onShowOnHome && (
                          <button
                            type="button"
                            className="copilot-show-home-btn text-button"
                            onClick={() => {
                              onShowOnHome(filterForHome);
                              onClose();
                            }}
                          >
                            <svg
                              viewBox="0 0 24 24"
                              width="16"
                              height="16"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              aria-hidden="true"
                            >
                              <rect x="3" y="3" width="18" height="18" rx="2" />
                              <path d="M3 9h18M9 21V9" />
                            </svg>
                            <span>Show on home feed</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div
                  className="copilot-typing"
                  role="status"
                  aria-label="Thinking"
                >
                  <span className="copilot-typing-dot" />
                  <span className="copilot-typing-dot" />
                  <span className="copilot-typing-dot" />
                  <span className="text-meta">Thinking…</span>
                </div>
              )}

              {errorState && (
                <div
                  className={`copilot-status-banner ${
                    errorState.type === 'cooldown' || errorState.type === 'daily_limit'
                      ? 'is-danger'
                      : 'is-warning'
                  }`}
                  role="alert"
                >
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
                  <div className="copilot-status-content">
                    <p className="text-small">{errorState.message}</p>
                    {errorState.type === 'cooldown' &&
                      errorState.retryAfterSeconds > 0 && (
                        <p className="text-meta">
                          Try again in {formatCountdown(errorState.retryAfterSeconds)}.
                        </p>
                      )}
                    {canRetry && (
                      <button
                        type="button"
                        className="copilot-inline-action text-small"
                        onClick={retryLast}
                      >
                        Retry
                      </button>
                    )}
                    {errorState.type === 'session_expired' && (
                      <Link
                        to="/login"
                        className="copilot-inline-action text-small"
                        onClick={onClose}
                      >
                        Log in again
                      </Link>
                    )}
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Composer */}
        <footer className="copilot-drawer-footer">
          <form className="copilot-composer-form" onSubmit={handleSubmit}>
            <label htmlFor="copilot-composer-input" className="sr-only">
              Ask Campus Copilot
            </label>
            <textarea
              id="copilot-composer-input"
              className="copilot-composer-input text-small"
              rows={1}
              maxLength={maxChars}
              value={draft}
              onChange={(e) => updateDraft(e.target.value)}
              onKeyDown={handleKeyDownInput}
              placeholder={COPILOT_COMPOSER_PLACEHOLDER}
              disabled={isInputBlocked}
            />
            <button
              type="submit"
              className="copilot-send-btn"
              aria-label="Send message"
              disabled={isInputBlocked || !draft.trim()}
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
          <div className="copilot-composer-meta text-meta">
            <span>{COPILOT_COMPOSER_FOOTER}</span>
            <span>
              {draft.length} / {maxChars}
            </span>
          </div>
        </footer>
      </aside>
    </div>
  );
}
