import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Avatar from '../components/Avatar.jsx';
import SkillTabs from '../features/skillshare/components/SkillTabs.jsx';
import SkillCard from '../features/skillshare/components/SkillCard.jsx';
import SkillSkeleton from '../features/skillshare/components/SkillSkeleton.jsx';
import SessionModal from '../features/skillshare/components/SessionModal.jsx';
import ConfirmModal from '../features/teammates/components/ConfirmModal.jsx';
import InlineAlert from '../components/InlineAlert.jsx';
import Toast from '../components/Toast.jsx';
import { useSkillRequests, useSkillPosts } from '../features/skillshare/hooks.js';
import {
  confirmSkillRequest,
  declineSkillRequest,
  cancelSkillRequest,
  cancelSkillConnection,
  cancelSkillSession,
  closeSkillPost,
  reopenSkillPost,
  deleteSkillPost,
} from '../features/skillshare/api.js';
import {
  formatRelativeTime,
  formatSessionDateTime,
  formatSessionDateTile,
  getErrorMessage,
} from '../features/skillshare/constants.js';
import '../styles/skillshare.css';

export default function SkillShareMinePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'requests'; // 'requests' | 'confirmed' | 'posts'
  const [requestSubTab, setRequestSubTab] = useState('incoming'); // 'incoming' | 'sent'

  // Data hooks
  const {
    incoming,
    outgoing,
    loading: requestsLoading,
    error: requestsError,
    refetch: refetchRequests,
  } = useSkillRequests();

  const {
    posts: allPosts,
    loading: postsLoading,
    error: postsError,
    refetch: refetchPosts,
  } = useSkillPosts({});

  const myPosts = useMemo(
    () => allPosts.filter((p) => p.viewerState === 'author'),
    [allPosts]
  );

  // Confirmed connections are incoming or outgoing requests with status === 'confirmed'
  const confirmedConnections = useMemo(() => {
    const list = [
      ...incoming.filter((r) => r.status === 'confirmed'),
      ...outgoing.filter((r) => r.status === 'confirmed'),
    ];
    // Deduplicate by ID
    const seen = new Set();
    return list.filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    });
  }, [incoming, outgoing]);

  // Modals & action states
  const [sessionModalRequest, setSessionModalRequest] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [actionInProgress, setActionInProgress] = useState(false);
  const [actionError, setActionError] = useState(null);

  // Confirmation dialogs
  const [declineTarget, setDeclineTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelConnTarget, setCancelConnTarget] = useState(null);
  const [cancelSessionTarget, setCancelSessionTarget] = useState(null);
  const [deletePostTarget, setDeletePostTarget] = useState(null);

  useEffect(() => {
    document.title = 'My Skill Share | Campus Connect';
  }, []);

  const handleTabChange = (newTab) => {
    setSearchParams({ tab: newTab });
  };

  // 1. Confirm Request
  const handleConfirmRequest = async (requestId) => {
    try {
      setActionInProgress(true);
      setActionError(null);
      await confirmSkillRequest(requestId);
      setToastMessage('Request confirmed');
      refetchRequests();
    } catch (err) {
      setActionError(err);
    } finally {
      setActionInProgress(false);
    }
  };

  // 2. Decline Request
  const handleDeclineRequest = async () => {
    if (!declineTarget) return;
    try {
      setActionInProgress(true);
      setActionError(null);
      await declineSkillRequest(declineTarget.id);
      setDeclineTarget(null);
      setToastMessage('Request declined');
      refetchRequests();
    } catch (err) {
      setActionError(err);
    } finally {
      setActionInProgress(false);
    }
  };

  // 3. Cancel Pending Request (from Sent)
  const handleCancelPendingRequest = async () => {
    if (!cancelTarget) return;
    try {
      setActionInProgress(true);
      setActionError(null);
      await cancelSkillRequest(cancelTarget.id);
      setCancelTarget(null);
      setToastMessage('Request cancelled');
      refetchRequests();
    } catch (err) {
      setActionError(err);
    } finally {
      setActionInProgress(false);
    }
  };

  // 4. Cancel Confirmed Connection
  const handleCancelConnection = async () => {
    if (!cancelConnTarget) return;
    try {
      setActionInProgress(true);
      setActionError(null);
      await cancelSkillConnection(cancelConnTarget.id);
      setCancelConnTarget(null);
      setToastMessage('Connection cancelled');
      refetchRequests();
    } catch (err) {
      setActionError(err);
    } finally {
      setActionInProgress(false);
    }
  };

  // 5. Cancel Session
  const handleCancelSession = async () => {
    if (!cancelSessionTarget) return;
    try {
      setActionInProgress(true);
      setActionError(null);
      await cancelSkillSession(cancelSessionTarget.sessionId);
      setCancelSessionTarget(null);
      setToastMessage('Session cancelled');
      refetchRequests();
    } catch (err) {
      setActionError(err);
    } finally {
      setActionInProgress(false);
    }
  };

  // 6. Post Controls
  const handleClosePost = async (post) => {
    try {
      setActionInProgress(true);
      setActionError(null);
      await closeSkillPost(post.id);
      setToastMessage('Post closed');
      refetchPosts();
    } catch (err) {
      setActionError(err);
    } finally {
      setActionInProgress(false);
    }
  };

  const handleReopenPost = async (post) => {
    try {
      setActionInProgress(true);
      setActionError(null);
      await reopenSkillPost(post.id);
      setToastMessage('Post reopened');
      refetchPosts();
    } catch (err) {
      setActionError(err);
    } finally {
      setActionInProgress(false);
    }
  };

  const handleDeletePost = async () => {
    if (!deletePostTarget) return;
    try {
      setActionInProgress(true);
      setActionError(null);
      await deleteSkillPost(deletePostTarget.id);
      setDeletePostTarget(null);
      setToastMessage('Post deleted');
      refetchPosts();
    } catch (err) {
      setActionError(err);
    } finally {
      setActionInProgress(false);
    }
  };

  const handleSessionSaved = () => {
    setToastMessage('Session saved. Both of you will get reminders.');
    refetchRequests();
  };

  return (
    <div className="skill-page-container">
      {/* Page Header */}
      <div className="skill-page-header">
        <h1 className="skill-page-title">My Skill Share</h1>
        <Link to="/skills/new" className="skill-btn skill-btn--primary">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            aria-hidden="true"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Share a skill
        </Link>
      </div>

      {/* Main navigation tabs: Explore | My Skill Share */}
      <SkillTabs />

      {/* Internal sub-tabs: Requests | Confirmed | My posts */}
      <div
        className="skill-mine-subtabs"
        role="tablist"
        aria-label="My Skill Share sections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={currentTab === 'requests'}
          className={`skill-mine-subtab${currentTab === 'requests' ? ' is-active' : ''}`}
          onClick={() => handleTabChange('requests')}
        >
          Requests
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={currentTab === 'confirmed'}
          className={`skill-mine-subtab${currentTab === 'confirmed' ? ' is-active' : ''}`}
          onClick={() => handleTabChange('confirmed')}
        >
          Confirmed ({confirmedConnections.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={currentTab === 'posts'}
          className={`skill-mine-subtab${currentTab === 'posts' ? ' is-active' : ''}`}
          onClick={() => handleTabChange('posts')}
        >
          My posts ({myPosts.length})
        </button>
      </div>

      {actionError && (
        <div className="skill-dialog__alert">
          <InlineAlert
            variant="error"
            message={getErrorMessage(actionError)}
            action={{ label: 'Dismiss', onClick: () => setActionError(null) }}
          />
        </div>
      )}

      {/* TAB 1: REQUESTS */}
      {currentTab === 'requests' && (
        <div className="skill-mine-tab-content">
          {/* Segmented Control Incoming | Sent */}
          <div className="skill-switch-container">
            <div
              className="skill-switch-group"
              role="radiogroup"
              aria-label="Request direction"
            >
              <button
                type="button"
                role="radio"
                aria-checked={requestSubTab === 'incoming'}
                tabIndex={requestSubTab === 'incoming' ? 0 : -1}
                className={`skill-switch-btn${requestSubTab === 'incoming' ? ' is-selected' : ''}`}
                onClick={() => setRequestSubTab('incoming')}
              >
                Incoming ({incoming.length})
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={requestSubTab === 'sent'}
                tabIndex={requestSubTab === 'sent' ? 0 : -1}
                className={`skill-switch-btn${requestSubTab === 'sent' ? ' is-selected' : ''}`}
                onClick={() => setRequestSubTab('sent')}
              >
                Sent ({outgoing.length})
              </button>
            </div>
          </div>

          {requestsLoading ? (
            <SkillSkeleton count={2} />
          ) : requestsError ? (
            <div className="skill-error-container">
              <InlineAlert
                variant="error"
                message={getErrorMessage(requestsError)}
                action={{ label: 'Retry', onClick: refetchRequests }}
              />
            </div>
          ) : requestSubTab === 'incoming' ? (
            incoming.length === 0 ? (
              <div className="skill-empty-card" role="status">
                <p className="skill-empty-text">No requests yet.</p>
              </div>
            ) : (
              <div className="skill-requests-list">
                {incoming.map((req) => (
                  <div key={req.id} className="skill-request-card">
                    <div className="skill-request-card__header">
                      <Avatar
                        src={req.from?.avatar}
                        name={req.from?.name || 'User'}
                        className="skill-card__avatar"
                      />
                      <div className="skill-card__author-info">
                        <span className="skill-card__author-name">{req.from?.name}</span>
                        <span className="skill-card__author-meta">
                          {[
                            req.from?.department,
                            req.from?.year
                              ? `Year ${req.from.year.replace(/[^0-9]/g, '') || req.from.year}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                          {' · '}
                          {formatRelativeTime(req.createdAt)}
                        </span>
                      </div>
                      <span className={`skill-badge skill-badge--req-${req.status}`}>
                        {req.status === 'pending' && 'Pending'}
                        {req.status === 'confirmed' && 'Confirmed'}
                        {req.status === 'declined' && 'Declined'}
                        {req.status === 'cancelled' && 'Cancelled'}
                      </span>
                    </div>

                    <div className="skill-request-card__body">
                      <p className="skill-request-card__post-title">
                        Skill: <strong>{req.postTitle || 'Skill Post'}</strong>
                      </p>
                      {req.message && (
                        <p className="skill-request-card__message">"{req.message}"</p>
                      )}
                    </div>

                    {req.status === 'pending' && (
                      <div className="skill-request-card__actions">
                        <button
                          type="button"
                          className="skill-btn skill-btn--primary-sm"
                          onClick={() => handleConfirmRequest(req.id)}
                          disabled={actionInProgress}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className="skill-btn skill-btn--secondary-sm"
                          onClick={() => setDeclineTarget(req)}
                          disabled={actionInProgress}
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          ) : outgoing.length === 0 ? (
            <div className="skill-empty-card" role="status">
              <p className="skill-empty-text">You haven't sent any requests.</p>
              <Link to="/skills" className="skill-btn skill-btn--primary">
                Browse skills
              </Link>
            </div>
          ) : (
            <div className="skill-requests-list">
              {outgoing.map((req) => (
                <div key={req.id} className="skill-request-card">
                  <div className="skill-request-card__header">
                    <Avatar
                      src={req.to?.avatar}
                      name={req.to?.name || 'User'}
                      className="skill-card__avatar"
                    />
                    <div className="skill-card__author-info">
                      <span className="skill-card__author-name">{req.to?.name}</span>
                      <span className="skill-card__author-meta">
                        {[
                          req.to?.department,
                          req.to?.year
                            ? `Year ${req.to.year.replace(/[^0-9]/g, '') || req.to.year}`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                        {' · '}
                        {formatRelativeTime(req.createdAt)}
                      </span>
                    </div>
                    <span className={`skill-badge skill-badge--req-${req.status}`}>
                      {req.status === 'pending' && 'Pending'}
                      {req.status === 'confirmed' && 'Confirmed'}
                      {req.status === 'declined' && 'Declined'}
                      {req.status === 'cancelled' && 'Cancelled'}
                    </span>
                  </div>

                  <div className="skill-request-card__body">
                    <p className="skill-request-card__post-title">
                      Skill: <strong>{req.postTitle || 'Skill Post'}</strong>
                    </p>
                    {req.message && (
                      <p className="skill-request-card__message">"{req.message}"</p>
                    )}
                  </div>

                  {req.status === 'pending' && (
                    <div className="skill-request-card__actions">
                      <button
                        type="button"
                        className="skill-btn skill-btn--ghost-sm"
                        onClick={() => setCancelTarget(req)}
                        disabled={actionInProgress}
                      >
                        Cancel request
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CONFIRMED */}
      {currentTab === 'confirmed' && (
        <div className="skill-mine-tab-content">
          {requestsLoading ? (
            <SkillSkeleton count={2} />
          ) : requestsError ? (
            <div className="skill-error-container">
              <InlineAlert
                variant="error"
                message={getErrorMessage(requestsError)}
                action={{ label: 'Retry', onClick: refetchRequests }}
              />
            </div>
          ) : confirmedConnections.length === 0 ? (
            <div className="skill-empty-card" role="status">
              <p className="skill-empty-text">No confirmed connections yet.</p>
            </div>
          ) : (
            <div className="skill-confirmed-list">
              {confirmedConnections.map((conn) => {
                const session = conn.session;
                const hasSession = Boolean(session && session.status !== 'cancelled');
                const isUpcoming = hasSession && !session.isCompleted;

                const dateTile = hasSession
                  ? formatSessionDateTile(session.startAt)
                  : null;

                return (
                  <div key={conn.id} className="skill-confirmed-card">
                    <div className="skill-confirmed-card__header">
                      <div className="skill-confirmed-card__avatars">
                        <Avatar
                          src={conn.from?.avatar}
                          name={conn.from?.name || 'User'}
                          className="skill-card__avatar"
                        />
                        <Avatar
                          src={conn.to?.avatar}
                          name={conn.to?.name || 'User'}
                          className="skill-card__avatar skill-card__avatar--overlap"
                        />
                      </div>
                      <div className="skill-confirmed-card__meta">
                        <span className="skill-confirmed-card__names">
                          {conn.from?.name} & {conn.to?.name}
                        </span>
                        <p className="skill-confirmed-card__skill">
                          {conn.postTitle || 'Skill Share Connection'}
                        </p>
                      </div>
                      <span className="skill-badge skill-badge--confirmed">
                        Confirmed
                      </span>
                    </div>

                    {/* Session Row or Set Up Session Button */}
                    <div className="skill-confirmed-card__session-box">
                      {hasSession ? (
                        <div className="skill-session-row">
                          <div className="skill-date-tile" aria-hidden="true">
                            <span className="skill-date-tile__month">
                              {dateTile?.month}
                            </span>
                            <span className="skill-date-tile__day">{dateTile?.day}</span>
                            <span className="skill-date-tile__weekday">
                              {dateTile?.weekday}
                            </span>
                          </div>
                          <div className="skill-session-info">
                            <div className="skill-session-info__title-row">
                              <h4 className="skill-session-info__title">
                                {session.title}
                              </h4>
                              <span
                                className={`skill-badge skill-badge--session-${isUpcoming ? 'upcoming' : 'completed'}`}
                              >
                                {isUpcoming ? 'Upcoming' : 'Completed'}
                              </span>
                            </div>
                            <p className="skill-session-info__time">
                              {formatSessionDateTime(session.startAt, session.endAt)}
                            </p>
                            <p className="skill-session-info__place">
                              📍 {session.place}
                            </p>
                            {session.notes && (
                              <p className="skill-session-info__notes">
                                📝 {session.notes}
                              </p>
                            )}
                          </div>
                          {isUpcoming && (
                            <button
                              type="button"
                              className="skill-btn skill-btn--ghost-sm"
                              onClick={() =>
                                setCancelSessionTarget({
                                  sessionId: session.id || session._id,
                                })
                              }
                              disabled={actionInProgress}
                            >
                              Cancel session
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="skill-confirmed-card__no-session">
                          <p className="skill-confirmed-card__prompt">
                            Ready to learn together? Schedule a time and place on campus.
                          </p>
                          <button
                            type="button"
                            className="skill-btn skill-btn--primary"
                            onClick={() => setSessionModalRequest(conn)}
                          >
                            Set up session
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Cancel Connection Ghost */}
                    <div className="skill-confirmed-card__footer">
                      <button
                        type="button"
                        className="skill-btn skill-btn--ghost-danger"
                        onClick={() => setCancelConnTarget(conn)}
                        disabled={actionInProgress}
                      >
                        Cancel connection
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MY POSTS */}
      {currentTab === 'posts' && (
        <div className="skill-mine-tab-content">
          {postsLoading ? (
            <SkillSkeleton count={2} />
          ) : postsError ? (
            <div className="skill-error-container">
              <InlineAlert
                variant="error"
                message={getErrorMessage(postsError)}
                action={{ label: 'Retry', onClick: refetchPosts }}
              />
            </div>
          ) : myPosts.length === 0 ? (
            <div className="skill-empty-card" role="status">
              <p className="skill-empty-text">You haven't shared a skill yet.</p>
              <Link to="/skills/new" className="skill-btn skill-btn--primary">
                Share a skill
              </Link>
            </div>
          ) : (
            <div className="skill-card-grid">
              {myPosts.map((post) => (
                <SkillCard
                  key={post.id}
                  post={post}
                  isMyPostView
                  onCloseClick={handleClosePost}
                  onReopenClick={handleReopenPost}
                  onDeleteClick={(p) => setDeletePostTarget(p)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals & Confirmations */}
      {sessionModalRequest && (
        <SessionModal
          open={Boolean(sessionModalRequest)}
          request={sessionModalRequest}
          onClose={() => setSessionModalRequest(null)}
          onSuccess={handleSessionSaved}
        />
      )}

      <ConfirmModal
        open={Boolean(declineTarget)}
        title="Decline this request?"
        message="The sender will be notified that you could not connect at this time."
        confirmLabel="Decline request"
        cancelLabel="Keep request"
        danger
        onConfirm={handleDeclineRequest}
        onCancel={() => setDeclineTarget(null)}
      />

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel request?"
        message={`Your request to ${cancelTarget?.to?.name || 'this user'} for ${cancelTarget?.postTitle || 'this skill'} will be withdrawn. You can send a new one later.`}
        confirmLabel="Cancel request"
        cancelLabel="Keep request"
        busyLabel="Cancelling..."
        danger
        onConfirm={handleCancelPendingRequest}
        onCancel={() => setCancelTarget(null)}
      />

      <ConfirmModal
        open={Boolean(cancelConnTarget)}
        title="Cancel this connection?"
        message="This will also cancel its scheduled session."
        confirmLabel="Cancel connection"
        cancelLabel="Keep connection"
        busyLabel="Cancelling..."
        danger
        onConfirm={handleCancelConnection}
        onCancel={() => setCancelConnTarget(null)}
      />

      <ConfirmModal
        open={Boolean(cancelSessionTarget)}
        title="Cancel this session?"
        message="Both participants will see the session as cancelled."
        confirmLabel="Cancel session"
        cancelLabel="Keep session"
        busyLabel="Cancelling..."
        danger
        onConfirm={handleCancelSession}
        onCancel={() => setCancelSessionTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deletePostTarget)}
        title="Delete this post?"
        message="Pending requests will be cancelled; confirmed connections stay."
        confirmLabel="Delete post"
        cancelLabel="Keep post"
        busyLabel="Deleting..."
        danger
        onConfirm={handleDeletePost}
        onCancel={() => setDeletePostTarget(null)}
      />

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
}
