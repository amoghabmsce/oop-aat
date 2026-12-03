import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useCopilotHistory } from '../hooks/useCopilotHistory.js';
import CopilotResultCard from '../components/copilot/CopilotResultCard.jsx';
import ConfirmModal from '../features/teammates/components/ConfirmModal.jsx';
import '../styles/copilot.css';

function formatShortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function CopilotHistoryPage() {
  const outletContext = useOutletContext() || {};
  const { onContinueCopilotChat } = outletContext;

  const {
    conversations,
    groupedConversations,
    nextCursor,
    search,
    setSearch,
    filterChip,
    setFilterChip,
    loading,
    loadingMore,
    error,
    selectedId,
    setSelectedId,
    selectedDetail,
    detailLoading,
    pendingDelete,
    loadMore,
    retry,
    togglePin,
    renameConversation,
    deleteWithUndo,
    undoDelete,
    clearAll,
  } = useCopilotHistory();

  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [renamingId, setRenamingId] = useState(null);
  const [renameDraft, setRenameDraft] = useState('');

  useEffect(() => {
    document.title = 'Chat history · Campus Connect';
  }, []);

  const handleStartRename = (conv) => {
    setRenamingId(conv.id);
    setRenameDraft(conv.title);
  };

  const handleSaveRename = async (id) => {
    const ok = await renameConversation(id, renameDraft);
    if (ok) {
      setRenamingId(null);
      setRenameDraft('');
    }
  };

  const activeConv = selectedDetail?.conversation;
  const activeMessages = selectedDetail?.messages || [];

  return (
    <div className="copilot-history-page">
      {/* Header */}
      <header className="copilot-history-header">
        <div>
          <Link to="/" className="copilot-back-link text-small">
            &larr; Home
          </Link>
          <span className="copilot-history-eyebrow text-badge">CAMPUS COPILOT</span>
          <h1 className="text-page-title">Chat history</h1>
        </div>

        {conversations.length > 0 && (
          <button
            type="button"
            className="copilot-clear-all-btn text-button"
            onClick={() => setClearModalOpen(true)}
          >
            Clear all history
          </button>
        )}
      </header>

      {/* Privacy Notice */}
      <div className="copilot-privacy-strip" role="note">
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
        <span className="text-small">
          Your Copilot chats are strictly visible only to you. You can review or delete
          them any time.
        </span>
      </div>

      {/* Undo Delete Banner */}
      {pendingDelete && (
        <div className="copilot-undo-banner" role="status" aria-live="polite">
          <span className="text-small">Deleted &ldquo;{pendingDelete.title}&rdquo;</span>
          <button
            type="button"
            className="copilot-undo-btn text-small"
            onClick={undoDelete}
          >
            Undo
          </button>
        </div>
      )}

      {/* Main Split Layout */}
      <div className="copilot-history-grid">
        {/* Left Pane: Search, Filters & Grouped List */}
        <section className="copilot-history-list-pane" aria-label="Saved conversations">
          <div className="copilot-history-search-box">
            <label htmlFor="copilot-history-search" className="sr-only">
              Search conversations
            </label>
            <input
              id="copilot-history-search"
              type="search"
              className="copilot-history-search-input text-small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations…"
            />
          </div>

          <div
            className="copilot-history-chips"
            role="tablist"
            aria-label="Filter conversations"
          >
            {[
              { id: 'all', label: 'All' },
              { id: 'pinned', label: 'Pinned' },
              { id: 'team', label: 'Teams' },
              { id: 'tutoring', label: 'Skill share' },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                role="tab"
                aria-selected={filterChip === chip.id}
                className={`copilot-chip-btn text-small ${filterChip === chip.id ? 'is-active' : ''}`}
                onClick={() => setFilterChip(chip.id)}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="copilot-loading-box" aria-busy="true">
              <div className="copilot-skeleton-line" />
              <div className="copilot-skeleton-line is-short" />
            </div>
          ) : error ? (
            <div className="copilot-status-banner is-warning" role="alert">
              <span>{error}</span>
              <button
                type="button"
                className="copilot-inline-action text-small"
                onClick={retry}
              >
                Retry
              </button>
            </div>
          ) : groupedConversations.length === 0 ? (
            <div className="copilot-history-empty">
              <h2 className="text-card-title">
                {search.trim() || filterChip !== 'all'
                  ? 'No matching chats'
                  : 'No chats yet'}
              </h2>
              <p className="text-small">
                {search.trim() || filterChip !== 'all'
                  ? 'Try clearing your search or switching filters.'
                  : 'Open Campus Copilot from the top bar to find teammates, skills, or events.'}
              </p>
            </div>
          ) : (
            <div className="copilot-history-groups">
              {groupedConversations.map(([groupLabel, list]) => (
                <div key={groupLabel} className="copilot-history-group">
                  <h2 className="copilot-group-label text-badge">{groupLabel}</h2>
                  <div className="copilot-group-items">
                    {list.map((conv) => (
                      <div
                        key={conv.id}
                        className={`copilot-history-item ${selectedId === conv.id ? 'is-selected' : ''}`}
                      >
                        {renamingId === conv.id ? (
                          <form
                            className="copilot-rename-form"
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleSaveRename(conv.id);
                            }}
                          >
                            <label htmlFor={`rename-${conv.id}`} className="sr-only">
                              Conversation title
                            </label>
                            <input
                              id={`rename-${conv.id}`}
                              type="text"
                              maxLength={60}
                              className="copilot-rename-input text-small"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              autoFocus
                            />
                            <button
                              type="submit"
                              className="copilot-inline-action text-small"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              className="copilot-inline-action text-small"
                              onClick={() => setRenamingId(null)}
                            >
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="copilot-history-select-btn"
                              onClick={() => setSelectedId(conv.id)}
                            >
                              <span className="copilot-history-item-title text-label">
                                {conv.title}
                              </span>
                              <span className="copilot-history-item-meta text-meta">
                                {formatShortDate(conv.lastMessageAt)} ·{' '}
                                {conv.messageCount} messages
                              </span>
                            </button>

                            <div className="copilot-history-item-actions">
                              <button
                                type="button"
                                className={`copilot-icon-btn ${conv.pinned ? 'is-pinned' : ''}`}
                                onClick={() => togglePin(conv)}
                                aria-label={
                                  conv.pinned ? 'Unpin conversation' : 'Pin conversation'
                                }
                                title={conv.pinned ? 'Unpin' : 'Pin'}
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
                                  <path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
                                </svg>
                              </button>

                              <button
                                type="button"
                                className="copilot-icon-btn"
                                onClick={() => handleStartRename(conv)}
                                aria-label={`Rename ${conv.title}`}
                                title="Rename"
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
                                  <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                                </svg>
                              </button>

                              <button
                                type="button"
                                className="copilot-icon-btn is-danger"
                                onClick={() => deleteWithUndo(conv)}
                                aria-label={`Delete ${conv.title}`}
                                title="Delete"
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
                                  <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                                </svg>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {nextCursor && (
                <button
                  type="button"
                  className="copilot-load-more-btn text-button"
                  onClick={loadMore}
                  disabled={loadingMore}
                >
                  {loadingMore ? 'Loading…' : 'Load more'}
                </button>
              )}
            </div>
          )}
        </section>

        {/* Right Pane: Read-Only Conversation Detail */}
        <section
          className="copilot-history-detail-pane"
          aria-label="Conversation transcript"
        >
          {detailLoading ? (
            <div className="copilot-loading-box" aria-busy="true">
              <div className="copilot-skeleton-line" />
              <div className="copilot-skeleton-line is-short" />
            </div>
          ) : !activeConv ? (
            <div className="copilot-history-empty">
              <p className="text-small">
                Select a conversation to view its messages and suggestions.
              </p>
            </div>
          ) : (
            <>
              <div className="copilot-detail-header">
                <div>
                  <h2 className="text-section-heading">{activeConv.title}</h2>
                  <p className="text-meta">
                    Last active {formatShortDate(activeConv.lastMessageAt)} at{' '}
                    {formatTime(activeConv.lastMessageAt)}
                  </p>
                </div>
                <div className="copilot-detail-actions">
                  {onContinueCopilotChat && (
                    <button
                      type="button"
                      className="copilot-continue-btn text-button"
                      onClick={() => onContinueCopilotChat(activeConv.id)}
                    >
                      Continue chat
                    </button>
                  )}
                  <button
                    type="button"
                    className="copilot-clear-all-btn text-button"
                    onClick={() => deleteWithUndo(activeConv)}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className="copilot-detail-messages">
                {activeMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={
                      msg.role === 'user'
                        ? 'copilot-msg-user-wrap'
                        : 'copilot-msg-assistant-wrap'
                    }
                  >
                    {msg.role === 'user' ? (
                      <div className="copilot-msg-user text-small">{msg.text}</div>
                    ) : (
                      <div className="copilot-msg-assistant-card">
                        <p className="copilot-msg-summary text-small">{msg.text}</p>
                        {msg.items?.length > 0 && (
                          <div className="copilot-cards-stack">
                            {msg.items.map((item) => (
                              <CopilotResultCard
                                key={`${item.kind}:${item.id}`}
                                item={item}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      <ConfirmModal
        open={clearModalOpen}
        title="Clear all chat history?"
        message="This will permanently delete all of your saved Campus Copilot conversations."
        confirmLabel="Clear all history"
        cancelLabel="Keep history"
        danger={true}
        onConfirm={async () => {
          setClearModalOpen(false);
          await clearAll();
        }}
        onCancel={() => setClearModalOpen(false)}
      />
    </div>
  );
}
