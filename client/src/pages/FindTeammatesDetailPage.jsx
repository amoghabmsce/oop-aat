import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import BackButton from '../components/BackButton.jsx';
import Avatar from '../components/Avatar.jsx';
import { profilePath } from '../utils/profilePath.js';
import Toast from '../components/Toast.jsx';
import ConfirmModal from '../features/teammates/components/ConfirmModal.jsx';
import ApplyModal from '../features/teammates/components/ApplyModal.jsx';
import MessageDialog from '../features/teammates/components/MessageDialog.jsx';
import { useTeamPost } from '../features/teammates/api.js';
import {
  formatCalendarDate,
  formatRelativeTime,
  formatDaysRemaining,
} from '../features/teammates/constants.js';
import '../styles/teammates.css';

const CATEGORY_LABELS = {
  project: 'Project Team',
  hackathon: 'Hackathon Team',
  competition: 'Competition Team',
  study_group: 'Study Group',
};

const EVENT_MODE_LABELS = {
  campus: 'On Campus',
  online: 'Online',
  hybrid: 'Hybrid',
};

export default function FindTeammatesDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    post: postData,
    members,
    applicants,
    loading,
    error,
    toastMessage,
    setToastMessage,
    actionInProgress,
    refetch,
    join,
    cancelJoin,
    admit,
    decline,
    leave,
    removeMember,
    changeStatus,
    deletePost,
  } = useTeamPost(id);

  // Modals & interaction states
  const [modalType, setModalType] = useState(null); // 'leave' | 'delete' | 'remove'
  const [targetMember, setTargetMember] = useState(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [selectedRoleForApply, setSelectedRoleForApply] = useState('');
  const [isMessageDialogOpen, setIsMessageDialogOpen] = useState(false);

  // Bookmark toggle state (persisted locally)
  const [isBookmarked, setIsBookmarked] = useState(() => {
    try {
      return localStorage.getItem(`cc_bookmark_${id}`) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (postData?.title) {
      document.title = `${postData.title} | Campus Connect`;
    } else {
      document.title = 'Team Request | Campus Connect';
    }
  }, [postData?.title]);

  const sortedApplicants = useMemo(() => {
    if (!Array.isArray(applicants)) return [];
    return [...applicants].sort(
      (a, b) => new Date(b.applied_at || b.created_at || 0) - new Date(a.applied_at || a.created_at || 0)
    );
  }, [applicants]);

  const handleBookmarkToggle = () => {
    const next = !isBookmarked;
    setIsBookmarked(next);
    try {
      localStorage.setItem(`cc_bookmark_${id}`, String(next));
    } catch {
      // Ignore storage errors
    }
    setToastMessage(next ? 'Pitch bookmarked!' : 'Bookmark removed.');
  };

  const handleShare = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        setToastMessage('Link copied to clipboard!');
      } else {
        setToastMessage('URL: ' + window.location.href);
      }
    } catch {
      setToastMessage('Link copied to clipboard!');
    }
  };

  const handleOpenApplyModal = (roleName = '') => {
    setSelectedRoleForApply(roleName);
    setIsApplyModalOpen(true);
  };

  const handleApplySubmit = async (applicationData) => {
    setIsApplyModalOpen(false);
    const res = await join();
    if (res?.success) {
      setToastMessage(
        `Application sent for ${applicationData.role || 'team role'}!`
      );
    }
  };

  const handleToggleStatus = async () => {
    if (!postData) return;
    const nextStatus = postData.status === 'open' ? 'closed' : 'open';
    const res = await changeStatus(nextStatus);
    if (!res.success && res.code === 'EXPIRED') {
      setToastMessage('Change the apply-by date to reopen.');
    }
  };

  const handleLeaveConfirm = async () => {
    setModalType(null);
    await leave();
  };

  const handleRemoveConfirm = async () => {
    if (!targetMember) return;
    const m = targetMember;
    setModalType(null);
    setTargetMember(null);
    await removeMember(m.id || m._id);
  };

  const handleDeclineConfirm = async () => {
    if (!targetMember) return;
    const target = targetMember;
    setModalType(null);
    setTargetMember(null);
    await decline(target.id || target._id);
  };

  const handleDeleteConfirm = async () => {
    setModalType(null);
    const res = await deletePost();
    if (res.success) {
      setTimeout(() => {
        navigate('/find-teammates', { replace: true });
      }, 500);
    }
  };

  if (loading) {
    return (
      <section className="team-detail-container" aria-busy="true">
        <div className="team-detail-top-bar">
          <BackButton label="Back to Find Teammates" fallbackTarget="/find-teammates" />
        </div>
        <div className="team-skeleton-card" style={{ height: '100px', marginBottom: '16px' }} />
        <div className="team-skeleton-card" style={{ height: '240px', marginBottom: '16px' }} />
        <div className="team-skeleton-card" style={{ height: '200px' }} />
      </section>
    );
  }

  if (error || !postData) {
    const isNotFound = error === "This team request isn't available.";
    return (
      <section className="team-detail-container">
        <div className="team-detail-top-bar">
          <BackButton label="Back to Find Teammates" fallbackTarget="/find-teammates" />
        </div>
        <div className="team-empty-state" role="alert">
          <h3 className="team-empty-title">This team request isn't available.</h3>
          <p className="team-empty-subtitle">
            It may have been deleted by the host or the link might be incorrect.
          </p>
          {isNotFound ? (
            <Link to="/find-teammates" className="team-btn-primary">
              Back to Find Teammates
            </Link>
          ) : (
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
              <button
                type="button"
                className="team-btn-primary"
                onClick={refetch}
              >
                Retry
              </button>
              <Link to="/find-teammates" className="team-btn-secondary">
                Back to Find Teammates
              </Link>
            </div>
          )}
        </div>
      </section>
    );
  }

  const host = postData.host || {};
  const isHost = postData.viewerState === 'host';
  const isMember = postData.viewerState === 'member';
  const isPending = postData.viewerState === 'pending';
  const isDeclined = postData.viewerState === 'declined';
  const isClosedOrExpired = Boolean(
    postData.is_closed || postData.is_expired || postData.isClosed || postData.isExpired
  );
  const isFull = Boolean(postData.is_full || postData.isFull);

  const formattedHostYear = host.year
    ? `Year ${String(host.year).replace(/[^0-9]/g, '') || host.year}`
    : '';
  const hostDepartmentYear = [formattedHostYear, host.department]
    .filter(Boolean)
    .join(' · ') || host.department || 'Student';

  const memberCount = postData.member_count ?? postData.memberCount ?? 1;
  const teamSize = postData.team_size ?? postData.teamSize ?? 4;
  const percentFilled = Math.min(100, Math.round((memberCount / teamSize) * 100));
  const remainingSpots = Math.max(0, teamSize - memberCount);
  const daysText = formatDaysRemaining(postData.apply_by || postData.applyBy);

  // Normalize category & event mode display labels
  const categoryRaw = String(postData.category || 'project').toLowerCase();
  const categoryLabel = CATEGORY_LABELS[categoryRaw] || postData.category || 'Project Team';
  const eventModeRaw = String(postData.event_mode || 'campus').toLowerCase();
  const eventModeLabel = EVENT_MODE_LABELS[eventModeRaw] || postData.event_mode || 'On Campus';

  // Normalized roles array (each item is { name, skills })
  const roles = Array.isArray(postData.roles)
    ? postData.roles.map((r) =>
        typeof r === 'string'
          ? { name: r, skills: [] }
          : { name: r?.name || '', skills: Array.isArray(r?.skills) ? r.skills : [] }
      ).filter((r) => r.name)
    : [];

  const hasCompleted = Boolean(postData.progress_so_far || postData.scope_completed);
  const hasUpcoming = Boolean(postData.next_milestone || postData.scope_upcoming);

  const postCreatedAt = postData.created_at || postData.createdAt;
  const isWithin24Hours = postCreatedAt
    ? Date.now() - new Date(postCreatedAt).getTime() <= 24 * 60 * 60 * 1000
    : true;

  return (
    <section className="team-detail-container" aria-labelledby="detail-title">
      {/* Top Bar: Back Button, Share Pitch, and Deadline Badge */}
      <div className="team-detail-top-bar">
        <BackButton label="Back to Find Teammates" fallbackTarget="/find-teammates" />

        <div className="team-top-bar-right">
          <button
            type="button"
            onClick={handleShare}
            className="team-share-pitch-btn"
            aria-label="Share pitch link"
          >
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
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
            <span>Share Pitch</span>
          </button>

          <span
            className={`team-deadline-badge-pill ${
              isClosedOrExpired ? 'is-closed' : ''
            }`}
          >
            <span className="team-deadline-pulse-dot" aria-hidden="true" />
            <span>{daysText}</span>
          </span>
        </div>
      </div>

      {/* 12-Column Responsive Layout: Left 8 Cols (Dossier) + Right 4 Cols (Sidebar) */}
      <div className="team-detail-grid">
        {/* Left Pitch Dossier (8 cols) */}
        <article className="team-pitch-dossier">
          {/* Creator Header */}
          <div className="team-dossier-creator-header">
            <Link
              to={profilePath(host)}
              className="team-creator-profile-link"
              aria-label={`View ${host.name || 'creator'}'s profile`}
            >
              <Avatar
                src={host.avatar}
                name={host.name}
                className="team-dossier-avatar"
              />
              <div className="team-creator-meta">
                <div className="team-creator-name-row">
                  <span className="team-creator-name">
                    {host.name || 'Anonymous Student'}
                  </span>
                </div>
                <span className="team-creator-sub">
                  {[
                    hostDepartmentYear,
                    formatRelativeTime(postData.created_at || postData.createdAt),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
            </Link>

            <span className="team-badge-pill team-badge-category">
              {categoryLabel}
            </span>
          </div>

          {/* Headline Title, Tagline & Description */}
          <div className="team-dossier-headline-block">
            <span className="team-dossier-eyebrow">
              {postData.event_name ? `${categoryLabel} · ${postData.event_name}` : categoryLabel}
            </span>
            <h1 id="detail-title" className="text-page-title team-dossier-title">
              {postData.title}
            </h1>
            {postData.tagline && (
              <p className="team-dossier-tagline">{postData.tagline}</p>
            )}
            <p className="team-dossier-summary">{postData.description}</p>
          </div>

          {/* Scope & Deliverables Card */}
          <div className="team-scope-card">
            <div className="team-scope-header">
              <svg
                className="team-scope-header-icon"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
              <h2 className="team-scope-title">Scope & Deliverables</h2>
            </div>
            <p className="team-scope-body-text">
              {postData.description}
            </p>

            {/* Subgrid: rendered only if at least one milestone field is populated */}
            {(hasCompleted || hasUpcoming) && (
              <div className="team-scope-subgrid">
                {hasCompleted && (
                  <div className="team-scope-pill-card">
                    <svg
                      className="team-scope-check-icon"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                    </svg>
                    <div className="team-scope-pill-content">
                      <strong className="team-scope-pill-label">Completed:</strong>
                      <span className="team-scope-pill-desc">
                        {postData.progress_so_far || postData.scope_completed}
                      </span>
                    </div>
                  </div>
                )}

                {hasUpcoming && (
                  <div className="team-scope-pill-card">
                    <svg
                      className="team-scope-pending-icon"
                      width="18"
                      height="18"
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
                    <div className="team-scope-pill-content">
                      <strong className="team-scope-pill-label">Upcoming Sprint:</strong>
                      <span className="team-scope-pill-desc">
                        {postData.next_milestone || postData.scope_upcoming}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Required Technical Skills */}
          {Array.isArray(postData.skills) && postData.skills.length > 0 && (
            <div className="team-skills-section">
              <h2 className="team-section-eyebrow">Required Technical Skills</h2>
              <div className="team-skills-tags-wrap">
                {postData.skills.map((skill) => (
                  <span key={skill} className="team-skills-chip">
                    <span className="team-skills-dot" aria-hidden="true" />
                    <span>{skill}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Visual Blueprint Setup Banner: ONLY when real project_link exists */}
          {Boolean(postData.project_link && String(postData.project_link).trim()) && (
            <div className="team-preview-banner">
              <div className="team-preview-overlay">
                <div>
                  <span className="team-preview-eyebrow">Project Blueprint</span>
                  <p className="team-preview-headline">
                    Repository & Architecture Resources
                  </p>
                </div>
                <a
                  href={postData.project_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="team-preview-link-btn"
                  aria-label="Open project blueprint repository in new tab"
                >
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
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                  <span>View Blueprint</span>
                </a>
              </div>
            </div>
          )}

          {/* Roster Occupancy */}
          <div className="team-roster-occupancy-card">
            <div className="team-roster-header">
              <div className="team-roster-header-left">
                <svg
                  className="team-roster-icon"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <h2 className="team-roster-title">Roster Occupancy</h2>
              </div>
              <div className="team-roster-stats">
                <span className="team-roster-filled-text">
                  {memberCount} of {teamSize} members filled
                </span>
                <span className="team-roster-deadline-text">
                  ({daysText})
                </span>
              </div>
            </div>

            {/* Progress Track */}
            <div
              className="team-roster-progress-track"
              role="progressbar"
              aria-valuenow={percentFilled}
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div
                className="team-roster-progress-fill"
                style={{ width: `${percentFilled}%` }}
              />
            </div>

            <div className="team-roster-subtext">
              <span>{percentFilled}% team formed</span>
              <span>{remainingSpots} spots remaining</span>
            </div>
          </div>

          {/* Roster Composition Grid */}
          <div className="team-composition-section">
            <h2 className="team-section-eyebrow">Roster Composition</h2>

            <div className="team-composition-grid">
              {/* Confirmed Members */}
              {members.map((m) => {
                const isMemberHost = m.is_host || String(m.id) === String(host.id);
                const leadRoleDisplay = postData.host_role
                  ? `Team Lead · ${postData.host_role}`
                  : 'Team Lead';

                return (
                  <div key={m.id || m._id} className="team-roster-member-card">
                    <Link
                      to={m.id ? `/profile/${m.id}` : '#'}
                      className="team-member-info-link"
                    >
                      <Avatar
                        src={m.avatar}
                        name={m.name}
                        className="team-member-avatar"
                      />
                      <div className="team-member-meta">
                        <div className="team-member-name-row">
                          <span className="team-member-name">
                            {m.name || 'Team Member'}
                          </span>
                        </div>
                        <span className="team-member-role-title">
                          {isMemberHost ? leadRoleDisplay : 'Collaborator'}
                        </span>
                      </div>
                    </Link>

                    <div className="team-member-action-wrap">
                      <span
                        className={`team-member-status-badge ${
                          isMemberHost ? 'is-lead' : 'is-confirmed'
                        }`}
                      >
                        {isMemberHost ? 'Team Lead' : 'Confirmed'}
                      </span>

                      {/* If viewer is host and this is a non-host member, allow host to remove */}
                      {isHost && !isMemberHost && (
                        <button
                          type="button"
                          className="team-remove-member-btn"
                          title="Remove member"
                          onClick={() => {
                            setTargetMember(m);
                            setModalType('remove');
                          }}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Open Roles: from real postData.roles with role-specific skills */}
              {roles.map((roleObj, rIdx) => (
                <div
                  key={roleObj.name + rIdx}
                  className="team-open-role-card"
                  onClick={() => handleOpenApplyModal(roleObj.name)}
                  tabIndex={0}
                  role="button"
                  aria-label={`Apply for open role: ${roleObj.name}`}
                >
                  <div className="team-open-role-left">
                    <div className="team-open-role-icon-box">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    </div>
                    <div className="team-open-role-meta">
                      <div className="team-open-role-status-row">
                        <span className="team-open-role-badge">Open Role</span>
                        <span className="team-open-role-pulse" aria-hidden="true" />
                      </div>
                      <span className="team-open-role-name">{roleObj.name}</span>
                      {roleObj.skills && roleObj.skills.length > 0 ? (
                        <div className="team-open-role-skills">
                          {roleObj.skills.map((sk) => (
                            <span key={sk} className="team-role-skill-pill">
                              {sk}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="team-open-role-sub">
                          {postData.skills?.slice(0, 3).join(', ') || 'Collaborative mindset'}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="team-open-role-apply-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenApplyModal(roleObj.name);
                    }}
                  >
                    Apply
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Host Applicant Management Section (Host Only) */}
          {isHost && sortedApplicants.length > 0 && (
            <div className="team-applicants-section">
              <h2 className="team-section-eyebrow">
                Pending Applicants ({sortedApplicants.length})
              </h2>
              <div className="team-applicants-list">
                {sortedApplicants.map((app) => (
                  <div key={app.id} className="team-applicant-item">
                    <Link to={`/profile/${app.id}`} className="team-applicant-link">
                      <Avatar src={app.avatar} name={app.name} className="team-member-avatar" />
                      <div>
                        <strong>{app.name}</strong>
                        <p className="team-applicant-meta">
                          {app.department} · {app.year ? `Year ${app.year}` : ''}
                        </p>
                        {app.applied_at && (
                          <span
                            className="team-applicant-time"
                            title={new Date(app.applied_at).toLocaleString()}
                          >
                            Applied {formatRelativeTime(app.applied_at)}
                          </span>
                        )}
                      </div>
                    </Link>
                    <div className="team-applicant-btns">
                      <button
                        type="button"
                        className="team-btn-primary team-btn-sm"
                        onClick={() => admit(app.id)}
                        disabled={actionInProgress}
                      >
                        Admit
                      </button>
                      <button
                        type="button"
                        className="team-btn-secondary team-btn-sm"
                        onClick={() => {
                          setTargetMember(app);
                          setModalType('decline');
                        }}
                        disabled={actionInProgress}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Actions: Bookmark (kept), Ask Question (kept), Primary CTA */}
          <footer className="team-detail-footer-bar">
            <div className="team-footer-left">
              <button
                type="button"
                id="bookmark-pitch-btn"
                onClick={handleBookmarkToggle}
                className={`team-bookmark-btn ${isBookmarked ? 'is-active' : ''}`}
                aria-label={isBookmarked ? 'Pitch Bookmarked' : 'Bookmark Pitch'}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill={isBookmarked ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
                <span>{isBookmarked ? 'Pitch Bookmarked' : 'Bookmark Pitch'}</span>
              </button>
            </div>

            <div className="team-footer-right">
              {/* Ask Question Button */}
              <button
                type="button"
                onClick={() => setIsMessageDialogOpen(true)}
                className="team-ask-question-btn"
                aria-label="Ask team lead a question"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span>Ask Question</span>
              </button>

              {/* Dynamic Primary CTA based on Viewer State */}
              {isHost ? (
                <div className="team-host-cta-group">
                  <button
                    type="button"
                    className="team-btn-secondary"
                    onClick={handleToggleStatus}
                    disabled={actionInProgress}
                  >
                    {postData.status === 'open' ? 'Close listing' : 'Reopen listing'}
                  </button>
                  {isWithin24Hours ? (
                    <button
                      type="button"
                      className="team-btn-danger"
                      onClick={() => setModalType('delete')}
                      disabled={actionInProgress}
                    >
                      Delete
                    </button>
                  ) : (
                    <span
                      className="team-delete-locked-hint"
                      title="Listings posted more than 24 hours ago cannot be deleted by the host. Contact an admin to remove this post."
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                      <span>Posted &gt; 24h ago · Contact admin to delete</span>
                    </span>
                  )}
                </div>
              ) : isMember ? (
                <button
                  type="button"
                  className="team-btn-danger"
                  onClick={() => setModalType('leave')}
                  disabled={actionInProgress}
                >
                  Leave team
                </button>
              ) : isPending ? (
                <div className="team-pending-cta-group">
                  <button type="button" disabled className="team-btn-disabled">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>Request sent</span>
                  </button>
                  <button
                    type="button"
                    className="team-btn-secondary"
                    onClick={cancelJoin}
                    disabled={actionInProgress}
                  >
                    Cancel request
                  </button>
                </div>
              ) : isDeclined ? (
                <span className="team-declined-text">
                  Your request wasn't accepted
                </span>
              ) : isClosedOrExpired ? (
                <button type="button" disabled className="team-btn-disabled">
                  Closed
                </button>
              ) : isFull ? (
                <button type="button" disabled className="team-btn-disabled">
                  Team full
                </button>
              ) : (
                <button
                  type="button"
                  className="team-btn-primary team-request-join-btn"
                  onClick={() => handleOpenApplyModal()}
                  disabled={actionInProgress}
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
                  >
                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="8.5" cy="7" r="4" />
                    <line x1="20" y1="8" x2="20" y2="14" />
                    <line x1="23" y1="11" x2="17" y2="11" />
                  </svg>
                  <span>Request to Join</span>
                </button>
              )}
            </div>
          </footer>
        </article>

        {/* Right Sidebar Dossier (4 cols): Event Details ONLY, rebalanced layout */}
        <aside className="team-sidebar-dossier">
          <div className="team-sidebar-card team-sidebar-sticky">
            <div className="team-sidebar-card-header">
              <span className="team-sidebar-eyebrow">Event Details</span>
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="team-sidebar-header-icon"
              >
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>

            <div className="team-event-branding-row">
              <div className="team-event-logo-box">
                {(postData.event_name || 'CC').slice(0, 3).toUpperCase()}
              </div>
              <div className="team-event-branding-text">
                <h3 className="team-event-name">{postData.event_name}</h3>
                <p className="team-event-venue">
                  {postData.event_location || 'Campus'}
                </p>
              </div>
            </div>

            <div className="team-event-logistics-list">
              {/* Event Date */}
              {postData.event_date && (
                <div className="team-logistics-row">
                  <span className="team-logistics-label">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    <span>Event Date</span>
                  </span>
                  <span className="team-logistics-value">
                    {formatCalendarDate(postData.event_date || postData.eventDate)}
                  </span>
                </div>
              )}

              {/* Event Mode */}
              <div className="team-logistics-row">
                <span className="team-logistics-label">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="2" y1="12" x2="22" y2="12" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                  <span>Event Mode</span>
                </span>
                <span className="team-logistics-value">
                  {postData.event_mode_note
                    ? `${eventModeLabel} · ${postData.event_mode_note}`
                    : eventModeLabel}
                </span>
              </div>

              {/* Team Deadline */}
              <div className="team-logistics-row">
                <span className="team-logistics-label">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  <span>Apply Deadline</span>
                </span>
                <span className="team-logistics-value is-deadline">
                  {formatCalendarDate(postData.apply_by || postData.applyBy)}
                </span>
              </div>

              {/* Prize Pool (Rendered ONLY if non-empty) */}
              {postData.prize_pool && (
                <div className="team-logistics-row">
                  <span className="team-logistics-label">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="12" y1="1" x2="12" y2="23" />
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                    </svg>
                    <span>Prize Pool</span>
                  </span>
                  <span className="team-logistics-value">
                    {postData.prize_pool}
                  </span>
                </div>
              )}
            </div>

            {/* Perks Note (Rendered ONLY if non-empty) */}
            {postData.perks_note && (
              <div className="team-event-perks-box">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="16" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
                <span>{postData.perks_note}</span>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Interactive Modals */}
      <ApplyModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        onSubmit={handleApplySubmit}
        postTitle={postData.title}
        roles={roles}
        defaultRole={selectedRoleForApply}
        submitting={actionInProgress}
      />

      <MessageDialog
        isOpen={isMessageDialogOpen}
        onClose={() => setIsMessageDialogOpen(false)}
        hostName={host.name || 'Team Lead'}
        onSent={() => {
          setToastMessage(`Message delivered to ${host.name || 'Team Lead'}!`);
        }}
      />

      {modalType && (
        <ConfirmModal
          open={Boolean(modalType)}
          title={
            modalType === 'leave'
              ? 'Leave team?'
              : modalType === 'delete'
              ? 'Delete team request?'
              : modalType === 'decline'
              ? 'Decline this applicant?'
              : `Remove ${targetMember?.name || 'member'}?`
          }
          message={
            modalType === 'leave'
              ? 'Are you sure you want to leave this team? You can request to join again later.'
              : modalType === 'delete'
              ? 'This will permanently remove the listing and all member associations.'
              : modalType === 'decline'
              ? 'They will not be able to re-apply to this team request.'
              : 'This member will be removed from your team.'
          }
          confirmLabel={
            modalType === 'leave'
              ? 'Leave team'
              : modalType === 'delete'
              ? 'Delete'
              : modalType === 'decline'
              ? 'Decline applicant'
              : 'Remove'
          }
          danger={true}
          onConfirm={
            modalType === 'leave'
              ? handleLeaveConfirm
              : modalType === 'delete'
              ? handleDeleteConfirm
              : modalType === 'decline'
              ? handleDeclineConfirm
              : handleRemoveConfirm
          }
          onCancel={() => {
            setModalType(null);
            setTargetMember(null);
          }}
        />
      )}

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </section>
  );
}
