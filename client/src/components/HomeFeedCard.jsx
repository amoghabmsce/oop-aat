import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import { profilePath } from '../utils/profilePath.js';
import ConfirmModal from '../features/teammates/components/ConfirmModal.jsx';
import { formatRelativeTime, formatDate } from '../utils/date.js';
import { requestToJoinTeam } from '../features/teammates/api.js';

export default function HomeFeedCard({
  post,
  viewer,
  currentUser,
  onRequestConnect,
  onUpdatePost,
  onDeletePost,
  onToast,
}) {
  const [joining, setJoining] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  const author = post?.author || {};
  const authorName = author.name || 'Campus Student';
  const authorDept = author.department || '';
  const authorYear = author.year ? `Year ${author.year}` : '';
  const authorSubtitle = [authorYear, authorDept].filter(Boolean).join(' · ');

  const currentUserId = currentUser?.id || currentUser?._id;
  const isHost = post?.viewerState === 'host' || post?.viewerState === 'author';
  const isAdmin = currentUser?.role === 'admin';
  const canDelete = isHost || isAdmin;

  const isTeam = post?.kind === 'team_request' || post?.type === 'team_request';
  const isSkill = post?.kind === 'skill_share' || post?.type === 'skill_share';

  const badgeText = isTeam
    ? 'Team request'
    : post?.type === 'teach'
    ? 'Skill share: Teach'
    : 'Skill share: Learn';

  const detailUrl = isTeam
    ? `/find-teammates/${post?.id || post?._id}`
    : `/skills/${post?.id || post?._id}`;

  const handleSave = (e) => {
    e.preventDefault();
    const next = !saved;
    setSaved(next);
    if (onToast) {
      onToast(next ? 'Post saved to bookmarks' : 'Removed from bookmarks');
    }
  };

  const handleShare = async (e) => {
    e.preventDefault();
    const url = window.location.origin + detailUrl;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        if (onToast) onToast('Link copied to clipboard');
      } else if (onToast) {
        onToast('Link copied to clipboard');
      }
    } catch {
      if (onToast) onToast('Link copied to clipboard');
    }
  };

  const handleJoin = async () => {
    if (joining) return;
    setJoining(true);
    try {
      await requestToJoinTeam(post.id || post._id);
      if (onUpdatePost) {
        onUpdatePost(post.id || post._id, { viewerState: 'pending' });
      }
      if (onToast) onToast('Request sent to join team');
    } catch (err) {
      const msg = err.details?.message || err.message || 'Could not send join request';
      if (onToast) onToast(msg);
    } finally {
      setJoining(false);
    }
  };

  const handleDeleteClick = (e) => {
    e.preventDefault();
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    setDeleteModalOpen(false);
    if (onDeletePost) {
      await onDeletePost(post);
    }
  };

  // Collect display tags
  const tags = [];
  if (Array.isArray(post?.skills)) {
    tags.push(...post.skills.slice(0, 3));
  } else if (Array.isArray(post?.roles)) {
    post.roles.slice(0, 3).forEach((r) => {
      tags.push(typeof r === 'string' ? r : r.title || r.name);
    });
  } else if (Array.isArray(post?.tags)) {
    tags.push(...post.tags.slice(0, 3));
  }

  // Member count
  const memberInfo = post?.memberCount
    ? `${post.memberCount}${post.teamSize ? ` of ${post.teamSize}` : ''} members`
    : null;

  // Deadline info
  const deadlineInfo = post?.applyBy ? `Apply by ${formatDate(post.applyBy)}` : null;

  return (
    <article
      className="home-feed-card"
      data-kind={post?.kind}
      aria-labelledby={`post-title-${post?.id || post?._id}`}
    >
      <header className="home-feed-card-header">
        <div className="home-feed-card-author">
          <Avatar
            src={author.avatar || author.avatarUrl}
            name={authorName}
            alt={authorName}
            className="home-feed-card-avatar"
          />
          <div className="home-feed-card-author-info">
            <div className="home-feed-card-author-line">
              <Link
                to={author.id || author.username ? profilePath(author) : '#'}
                className="home-feed-card-author-name text-decoration-none"
              >
                {authorName}
              </Link>
              {isHost && <span className="home-badge-your-post">Your post</span>}
            </div>
            {authorSubtitle && (
              <span className="home-feed-card-author-sub">{authorSubtitle}</span>
            )}
          </div>
        </div>

        <div className="home-feed-card-badges">
          <span className="home-badge-category">{badgeText}</span>
          <span className="home-tag home-tag-subtle">
            {formatRelativeTime(post?.createdAt)}
          </span>
        </div>
      </header>

      {/* Reason Pill */}
      {post?.reason && (
        <div className="home-feed-card-reason" role="status">
          <svg
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83" />
          </svg>
          <span>{post.reason}</span>
        </div>
      )}

      <div className="home-feed-card-content">
        <h3 id={`post-title-${post?.id || post?._id}`} className="home-feed-card-title">
          <Link to={detailUrl}>{post?.title || 'Requirement'}</Link>
        </h3>
        <p className="home-feed-card-desc">{post?.description || ''}</p>
      </div>

      {tags.length > 0 && (
        <div className="home-feed-card-tags">
          {tags.map((tag, idx) => (
            <span key={idx} className="home-tag">
              {tag}
            </span>
          ))}
          {memberInfo && (
            <span className="home-tag home-tag-highlight">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              {memberInfo}
            </span>
          )}
          {deadlineInfo && (
            <span className="home-tag home-tag-subtle">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="3" y="4" width="18" height="17" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
              {deadlineInfo}
            </span>
          )}
        </div>
      )}

      <footer className="home-feed-card-footer">
        <div className="home-feed-card-actions">
          <button
            type="button"
            className={`home-action-btn ${saved ? 'is-active' : ''}`}
            onClick={handleSave}
            aria-label={saved ? 'Remove bookmark' : 'Bookmark post'}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
          <button
            type="button"
            className="home-action-btn"
            onClick={handleShare}
            aria-label="Share post link"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
            <span>Share</span>
          </button>

          {canDelete && (
            <button
              type="button"
              className="home-action-btn"
              onClick={handleDeleteClick}
              aria-label="Delete post"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              </svg>
              <span>Delete</span>
            </button>
          )}
        </div>

        {/* CTA Buttons per post state */}
        <div className="home-feed-card-cta">
          {isTeam ? (
            post?.viewerState === 'host' ? (
              <Link to={detailUrl} className="home-card-cta-btn home-card-cta-secondary">
                Manage team
              </Link>
            ) : post?.viewerState === 'member' ? (
              <button type="button" className="home-card-cta-btn home-card-cta-secondary" disabled>
                Joined
              </button>
            ) : post?.viewerState === 'pending' ? (
              <button type="button" className="home-card-cta-btn home-card-cta-secondary" disabled>
                Request sent
              </button>
            ) : post?.viewerState === 'declined' ? (
              <span className="home-tag home-tag-subtle">Request declined</span>
            ) : post?.isClosed ? (
              <span className="home-tag home-tag-subtle">Closed</span>
            ) : post?.isFull ? (
              <button type="button" className="home-card-cta-btn home-card-cta-secondary" disabled>
                Team full
              </button>
            ) : viewer?.teamLimitReached ? (
              <span className="home-limit-text">
                You're in 3 teams. Leave one to join another.
              </span>
            ) : (
              <button
                type="button"
                className="home-card-cta-btn home-card-cta-primary"
                onClick={handleJoin}
                disabled={joining}
              >
                {joining ? 'Joining...' : 'Request to join'}
              </button>
            )
          ) : isSkill ? (
            post?.viewerState === 'author' ? (
              <Link to={detailUrl} className="home-card-cta-btn home-card-cta-secondary">
                View offer
              </Link>
            ) : post?.viewerState === 'confirmed' ? (
              <button type="button" className="home-card-cta-btn home-card-cta-secondary" disabled>
                Open connection
              </button>
            ) : post?.viewerState === 'pending' ? (
              <button type="button" className="home-card-cta-btn home-card-cta-secondary" disabled>
                Request sent
              </button>
            ) : post?.viewerState === 'declined' ? (
              <span className="home-tag home-tag-subtle">Your request wasn't accepted</span>
            ) : post?.status === 'closed' ? (
              <span className="home-tag home-tag-subtle">Closed</span>
            ) : viewer?.skillLimitReached ? (
              <span className="home-limit-text">
                You have too many pending requests. Wait for a reply or cancel one.
              </span>
            ) : (
              <button
                type="button"
                className="home-card-cta-btn home-card-cta-secondary"
                onClick={() => onRequestConnect && onRequestConnect(post)}
              >
                Request to connect
              </button>
            )
          ) : (
            <Link to={detailUrl} className="home-card-cta-btn home-card-cta-primary">
              View details
            </Link>
          )}
        </div>
      </footer>

      {deleteModalOpen && (
        <ConfirmModal
          open={deleteModalOpen}
          title="Delete this post?"
          message="This will permanently remove the listing from the campus feed."
          confirmLabel="Delete post"
          cancelLabel="Keep post"
          danger={true}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteModalOpen(false)}
        />
      )}
    </article>
  );
}
