import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import BackButton from '../components/BackButton.jsx';
import Avatar from '../components/Avatar.jsx';
import { profilePath } from '../utils/profilePath.js';
import InlineAlert from '../components/InlineAlert.jsx';
import Toast from '../components/Toast.jsx';
import ConfirmModal from '../features/teammates/components/ConfirmModal.jsx';
import RequestModal from '../features/skillshare/components/RequestModal.jsx';
import SessionModal from '../features/skillshare/components/SessionModal.jsx';
import { useSkillPost, useSkillRequests } from '../features/skillshare/hooks.js';
import {
  closeSkillPost,
  reopenSkillPost,
  deleteSkillPost,
  cancelSkillRequest,
} from '../features/skillshare/api.js';
import { formatRelativeTime, getErrorMessage } from '../features/skillshare/constants.js';
import '../styles/skillshare.css';

export default function SkillShareDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { post, loading, error, refetch, setPost } = useSkillPost(id);
  const { incoming, outgoing, refetch: refetchRequests } = useSkillRequests();

  const [toastMessage, setToastMessage] = useState('');
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [cancelRequestConfirmOpen, setCancelRequestConfirmOpen] = useState(false);
  const [actionInProgress, setActionInProgress] = useState(false);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    if (post?.title) {
      document.title = `${post.title} | Skill Share | Campus Connect`;
    } else {
      document.title = 'Skill Share | Campus Connect';
    }
  }, [post?.title]);

  if (loading) {
    return (
      <div className="skill-detail-page-container">
        <BackButton label="Back to Skill Share" fallbackTarget="/skills" />
        <div className="skill-detail-card skill-card--skeleton">
          <div className="skill-skeleton-line skill-skeleton-line--title" />
          <div className="skill-card__meta-row">
            <div className="skill-skeleton-chip" />
            <div className="skill-skeleton-chip" />
          </div>
          <div className="skill-skeleton-line skill-skeleton-line--body" />
          <div className="skill-skeleton-line skill-skeleton-line--body" />
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="skill-detail-page-container">
        <BackButton label="Back to Skill Share" fallbackTarget="/skills" />
        <div className="skill-empty-card" role="status">
          <div className="skill-empty-icon" aria-hidden="true">
            <svg
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <p className="skill-empty-text">This post isn't available.</p>
          <Link to="/skills" className="skill-btn skill-btn--primary">
            Back to Skill Share
          </Link>
        </div>
      </div>
    );
  }

  const {
    type,
    title,
    category,
    tags = [],
    description,
    availability,
    status,
    author,
    viewerState = 'none',
    requestCount = 0,
    createdAt,
  } = post;

  const isClosed = status === 'closed';
  const isAuthor = viewerState === 'author';

  // Find active outgoing request for this post if pending or confirmed
  const activeOutgoingRequest = outgoing.find((r) => r.postId === post.id);
  const activeIncomingRequest = incoming.find(
    (r) => r.postId === post.id && r.status === 'confirmed'
  );
  const confirmedRequest =
    activeOutgoingRequest?.status === 'confirmed'
      ? activeOutgoingRequest
      : activeIncomingRequest;

  const authorSubtitle = [
    author?.department,
    author?.year ? `Year ${author.year.replace(/[^0-9]/g, '') || author.year}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleClosePost = async () => {
    try {
      setActionInProgress(true);
      setActionError(null);
      const updated = await closeSkillPost(post.id);
      setPost((prev) => ({ ...prev, status: updated.status }));
      setToastMessage('Post closed');
    } catch (err) {
      setActionError(err);
    } finally {
      setActionInProgress(false);
    }
  };

  const handleReopenPost = async () => {
    try {
      setActionInProgress(true);
      setActionError(null);
      const updated = await reopenSkillPost(post.id);
      setPost((prev) => ({ ...prev, status: updated.status }));
      setToastMessage('Post reopened');
    } catch (err) {
      setActionError(err);
    } finally {
      setActionInProgress(false);
    }
  };

  const handleDeletePost = async () => {
    try {
      setActionInProgress(true);
      setActionError(null);
      await deleteSkillPost(post.id);
      setDeleteConfirmOpen(false);
      navigate('/skills/mine?tab=posts', { replace: true });
    } catch (err) {
      setActionError(err);
      setActionInProgress(false);
    }
  };

  const handleCancelOutgoingRequest = async () => {
    if (!activeOutgoingRequest?.id) return;
    try {
      setActionInProgress(true);
      setActionError(null);
      await cancelSkillRequest(activeOutgoingRequest.id);
      setCancelRequestConfirmOpen(false);
      setToastMessage('Request cancelled');
      refetch();
      refetchRequests();
    } catch (err) {
      setActionError(err);
    } finally {
      setActionInProgress(false);
    }
  };

  const handleRequestCreated = () => {
    setToastMessage('Request sent');
    refetch();
    refetchRequests();
  };

  const handleSessionSaved = () => {
    setToastMessage('Session saved. Both of you will get reminders.');
    navigate('/skills/mine?tab=confirmed');
  };

  return (
    <div className="skill-detail-page-container">
      <BackButton label="Back to Skill Share" fallbackTarget="/skills" />

      {actionError && (
        <div className="skill-dialog__alert">
          <InlineAlert
            variant="error"
            message={getErrorMessage(actionError)}
            action={{ label: 'Dismiss', onClick: () => setActionError(null) }}
          />
        </div>
      )}

      {isClosed && (
        <div className="skill-closed-banner" role="status">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
          </svg>
          <span>This post is closed</span>
        </div>
      )}

      <article className="skill-detail-card">
        {/* 1. Page Title */}
        <h1 className="skill-detail-title">{title}</h1>

        {/* 2. Badges and Posted Time */}
        <div className="skill-detail__meta-row">
          <span className={`skill-badge skill-badge--type-${type}`}>
            {type === 'teach' ? (
              <>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
                Can teach
              </>
            ) : (
              <>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
                Wants to learn
              </>
            )}
          </span>
          <span className="skill-badge skill-badge--category">{category}</span>
          {createdAt && (
            <span className="skill-detail__time">
              Posted {formatRelativeTime(createdAt)}
            </span>
          )}
        </div>

        {/* 3. Author Row (Avatar, Name, Dept/Year, View Profile Link) */}
        <div className="skill-detail__author-row">
          <Avatar
            src={author?.avatar}
            name={author?.name || 'User'}
            className="skill-detail__author-avatar"
          />
          <div className="skill-detail__author-info">
            <span className="skill-detail__author-name">{author?.name}</span>
            <span className="skill-detail__author-meta">{authorSubtitle}</span>
          </div>
          <Link
            to={profilePath(author)}
            className="skill-btn skill-btn--ghost"
            aria-label={`View ${author?.name || 'author'}'s profile`}
          >
            View profile
          </Link>
        </div>

        {/* 4. About This Skill */}
        <section className="skill-detail__section" aria-labelledby="about-heading">
          <h2 id="about-heading" className="skill-detail__section-title">
            About this skill
          </h2>
          <p className="skill-detail__description">{description}</p>
        </section>

        {/* 5. Tags and Availability */}
        {tags.length > 0 && (
          <div className="skill-detail__tags-row" aria-label="Skill tags">
            {tags.map((tag) => (
              <span key={tag} className="skill-card__tag">
                {tag}
              </span>
            ))}
          </div>
        )}

        {availability && (
          <div className="skill-detail__availability">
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
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <div>
              <span className="skill-detail__avail-label">Availability: </span>
              <span className="skill-detail__avail-text">{availability}</span>
            </div>
          </div>
        )}

        {/* 6. Action Area */}
        <div className="skill-detail__actions-section">
          {isAuthor ? (
            <div className="skill-detail__author-bar">
              <Link
                to="/skills/mine?tab=requests"
                className="skill-btn skill-btn--secondary"
              >
                Requests ({requestCount})
              </Link>
              {isClosed ? (
                <button
                  type="button"
                  className="skill-btn skill-btn--secondary"
                  onClick={handleReopenPost}
                  disabled={actionInProgress}
                >
                  Reopen post
                </button>
              ) : (
                <button
                  type="button"
                  className="skill-btn skill-btn--secondary"
                  onClick={handleClosePost}
                  disabled={actionInProgress}
                >
                  Close post
                </button>
              )}
              <button
                type="button"
                className="skill-btn skill-btn--danger"
                onClick={() => setDeleteConfirmOpen(true)}
                disabled={actionInProgress}
              >
                Delete
              </button>
            </div>
          ) : viewerState === 'confirmed' ? (
            <div className="skill-detail__confirmed-box">
              <div className="skill-detail__confirmed-status">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <span>Confirmed. You can set up a session.</span>
              </div>
              <button
                type="button"
                className="skill-btn skill-btn--primary"
                onClick={() => setSessionModalOpen(true)}
              >
                Set up session
              </button>
            </div>
          ) : viewerState === 'pending' ? (
            <div className="skill-detail__pending-box">
              <button
                type="button"
                disabled
                className="skill-btn skill-btn--pending"
                aria-disabled="true"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  aria-hidden="true"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Request sent
              </button>
              {activeOutgoingRequest && (
                <button
                  type="button"
                  className="skill-btn skill-btn--ghost"
                  onClick={() => setCancelRequestConfirmOpen(true)}
                  disabled={actionInProgress}
                >
                  Cancel request
                </button>
              )}
            </div>
          ) : viewerState === 'declined' ? (
            <p className="skill-card__declined-text">Your request wasn't accepted</p>
          ) : isClosed ? (
            <button
              type="button"
              disabled
              className="skill-btn skill-btn--disabled"
              aria-disabled="true"
            >
              Post is closed
            </button>
          ) : (
            <button
              type="button"
              className="skill-btn skill-btn--primary"
              onClick={() => setRequestModalOpen(true)}
            >
              {type === 'learn' ? 'Offer to help' : 'Request to connect'}
            </button>
          )}
        </div>
      </article>

      {/* Modals */}
      {requestModalOpen && (
        <RequestModal
          open={requestModalOpen}
          post={post}
          onClose={() => setRequestModalOpen(false)}
          onSuccess={handleRequestCreated}
        />
      )}

      {sessionModalOpen && confirmedRequest && (
        <SessionModal
          open={sessionModalOpen}
          request={confirmedRequest}
          onClose={() => setSessionModalOpen(false)}
          onSuccess={handleSessionSaved}
        />
      )}

      <ConfirmModal
        open={deleteConfirmOpen}
        title="Delete this post?"
        message="Pending requests will be cancelled; confirmed connections stay."
        confirmLabel="Delete post"
        cancelLabel="Keep post"
        busyLabel="Deleting..."
        danger
        onConfirm={handleDeletePost}
        onCancel={() => setDeleteConfirmOpen(false)}
      />

      <ConfirmModal
        open={cancelRequestConfirmOpen}
        title="Cancel request?"
        message={`Your request to ${post?.author?.name || 'the author'} for ${post?.title || 'this skill'} will be withdrawn. You can send a new one later.`}
        confirmLabel="Cancel request"
        cancelLabel="Keep request"
        busyLabel="Cancelling..."
        danger
        onConfirm={handleCancelOutgoingRequest}
        onCancel={() => setCancelRequestConfirmOpen(false)}
      />

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
}
