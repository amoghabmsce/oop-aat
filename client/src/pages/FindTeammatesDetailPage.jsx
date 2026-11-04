import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import BackButton from '../components/BackButton.jsx';
import Avatar from '../components/Avatar.jsx';
import Toast from '../components/Toast.jsx';
import ConfirmModal from '../features/teammates/components/ConfirmModal.jsx';
import { useTeamPost } from '../features/teammates/api.js';
import {
  formatCalendarDate,
  formatRelativeTime,
} from '../features/teammates/constants.js';
import '../styles/teammates.css';

export default function FindTeammatesDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    post: postData,
    members,
    applicants,
    myTeamCount,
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

  // Modal dialog states
  const [modalType, setModalType] = useState(null); // 'leave' | 'delete' | 'remove'
  const [targetMember, setTargetMember] = useState(null);

  useEffect(() => {
    if (postData?.title) {
      document.title = `${postData.title} | Campus Connect`;
    } else {
      document.title = 'Team Request | Campus Connect';
    }
  }, [postData?.title]);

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
        <div className="team-detail-back-row">
          <BackButton label="Back to Find Teammates" fallbackTarget="/find-teammates" />
        </div>
        <div className="skeleton-card" style={{ height: '80px', marginBottom: '16px' }} />
        <div
          className="skeleton-card"
          style={{ height: '120px', marginBottom: '16px' }}
        />
        <div className="skeleton-card" style={{ height: '240px' }} />
      </section>
    );
  }

  if (error || !postData) {
    const isNotFound = error === "This team request isn't available.";
    return (
      <section className="team-detail-container">
        <div className="team-detail-back-row">
          <BackButton label="Back to Find Teammates" fallbackTarget="/find-teammates" />
        </div>
        <div className="team-empty-state" role="alert">
          <h3>This team request isn't available.</h3>
          <p>It may have been deleted by the host or the link might be incorrect.</p>
          {isNotFound ? (
            <Link to="/find-teammates" className="team-btn-primary team-footer-btn">
              Back to Find Teammates
            </Link>
          ) : (
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
              <button
                type="button"
                className="team-btn-primary team-footer-btn"
                onClick={refetch}
              >
                Retry
              </button>
              <Link to="/find-teammates" className="team-btn-secondary team-footer-btn">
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
  const isLimitReached =
    myTeamCount >= 3 && (!postData.viewerState || postData.viewerState === 'none');
  const isFull = Boolean(postData.is_full || postData.isFull);
  const isClosedOrExpired = Boolean(
    postData.is_closed || postData.is_expired || postData.isClosed || postData.isExpired
  );

  const formattedHostYear = host.year
    ? `Year ${String(host.year).replace(/[^0-9]/g, '') || host.year}`
    : '';
  const hostDepartmentYear = [host.department, formattedHostYear]
    .filter(Boolean)
    .join(' · ');

  return (
    <section className="team-detail-container" aria-labelledby="detail-title">
      <div className="team-detail-back-row">
        <BackButton label="Back to Find Teammates" fallbackTarget="/find-teammates" />
      </div>

      {/* 1. Header (no card) */}
      <header className="team-detail-header">
        <div className="team-detail-title-row">
          <h1 id="detail-title" className="text-page-title">
            {postData.title}
          </h1>
          {isClosedOrExpired ? (
            <span className="team-badge-closed">Closed</span>
          ) : isFull ? (
            <span className="team-badge-closed">Team full</span>
          ) : (
            <span className="team-badge-host">Open</span>
          )}
        </div>

        <div className="team-detail-host-row">
          <Avatar src={host.avatar} name={host.name} className="team-card-avatar" />
          <div className="team-card-host-meta">
            <strong className="team-card-host-name">
              {host.name || 'Anonymous Student'}
            </strong>
            <span className="team-card-host-sub">
              {[
                hostDepartmentYear,
                formatRelativeTime(postData.created_at || postData.createdAt),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
          {host.id && (
            <Link to={`/profile/${host.id}`} className="team-detail-host-link">
              View profile
            </Link>
          )}
        </div>
      </header>

      <div className="team-detail-sections">
        {/* 2. Action area (card) */}
        <section className="team-detail-card" aria-label="Team actions">
          <h2 className="team-detail-heading">Actions</h2>
          <div className="team-detail-actions">
            {isHost ? (
              <>
                <button
                  type="button"
                  className="team-btn-secondary team-footer-btn"
                  onClick={handleToggleStatus}
                  disabled={actionInProgress}
                >
                  {postData.status === 'open' ? 'Close requests' : 'Reopen requests'}
                </button>
                <button
                  type="button"
                  className="team-btn-danger team-footer-btn"
                  onClick={() => setModalType('delete')}
                  disabled={actionInProgress}
                >
                  Delete
                </button>
              </>
            ) : isMember ? (
              <button
                type="button"
                className="team-btn-danger team-footer-btn"
                onClick={() => setModalType('leave')}
                disabled={actionInProgress}
              >
                Leave team
              </button>
            ) : isPending ? (
              <>
                <button
                  type="button"
                  disabled
                  className="team-btn-disabled team-footer-btn"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Request sent
                </button>
                <button
                  type="button"
                  className="team-btn-secondary team-footer-btn"
                  onClick={cancelJoin}
                  disabled={actionInProgress}
                >
                  Cancel request
                </button>
              </>
            ) : isDeclined ? (
              <span className="team-footer-status-text">
                Your request wasn't accepted
              </span>
            ) : isClosedOrExpired ? (
              <button
                type="button"
                disabled
                className="team-btn-disabled team-footer-btn"
              >
                Closed
              </button>
            ) : isFull ? (
              <button
                type="button"
                disabled
                className="team-btn-disabled team-footer-btn"
              >
                Team full
              </button>
            ) : isLimitReached ? (
              <div className="team-limit-helper-block">
                <button
                  type="button"
                  disabled
                  className="team-btn-disabled team-footer-btn"
                >
                  Request to join
                </button>
                <span className="team-limit-warning" role="status">
                  You're in 3 teams. Leave one to join another.
                </span>
              </div>
            ) : (
              <button
                type="button"
                className="team-btn-primary team-footer-btn"
                disabled={actionInProgress}
                onClick={join}
              >
                {actionInProgress ? 'Sending...' : 'Request to join'}
              </button>
            )}
          </div>
        </section>

        {/* 3. Event Details */}
        <section className="team-detail-card" aria-label="Event information">
          <h2 className="team-detail-heading">Event</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div>
              <strong>Event:</strong> {postData.event_name || postData.eventName}
            </div>
            <div>
              <strong>Date:</strong>{' '}
              {formatCalendarDate(postData.event_date || postData.eventDate)}
            </div>
            <div>
              <strong>Location:</strong>{' '}
              {postData.event_location || postData.eventLocation}
            </div>
            <div style={{ color: 'var(--atlas-text-muted-strong, #5B7270)' }}>
              <strong>Apply by:</strong>{' '}
              {formatCalendarDate(postData.apply_by || postData.applyBy)}
            </div>
          </div>
        </section>

        {/* 4. About the project */}
        <section className="team-detail-card" aria-label="About the project">
          <h2 className="team-detail-heading">About the project</h2>
          <p style={{ margin: 0, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
            {postData.description}
          </p>
        </section>

        {/* 5. What we're looking for */}
        <section className="team-detail-card" aria-label="What we are looking for">
          <h2 className="team-detail-heading">What we're looking for</h2>
          {postData.roles?.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <strong style={{ display: 'block', marginBottom: '8px' }}>
                Roles needed:
              </strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {postData.roles.map((r) => (
                  <span key={r} className="team-role-chip">
                    {r}
                  </span>
                ))}
              </div>
            </div>
          )}

          {postData.skills?.length > 0 && (
            <div>
              <strong style={{ display: 'block', marginBottom: '8px' }}>
                Skills needed:
              </strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {postData.skills.map((s) => (
                  <span key={s} className="team-skill-tag">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 6. Team Roster */}
        <section className="team-detail-card" aria-label="Team members">
          <h2 className="team-detail-heading">
            Team ({postData.member_count ?? postData.memberCount ?? 1} of{' '}
            {postData.team_size ?? postData.teamSize} members)
          </h2>
          <div className="team-roster-list">
            {members.map((member) => {
              const mYear = member.year
                ? `Year ${String(member.year).replace(/[^0-9]/g, '') || member.year}`
                : '';
              const mDeptYear = [member.department, mYear].filter(Boolean).join(' · ');
              return (
                <div key={member.id || member._id} className="team-roster-item">
                  <div className="team-roster-user-info">
                    <Avatar
                      src={member.avatar}
                      name={member.name}
                      className="team-card-avatar"
                    />
                    <div>
                      <strong>{member.name}</strong>
                      <div style={{ fontSize: '12px', color: '#5B7270' }}>
                        {mDeptYear}
                      </div>
                    </div>
                    {member.is_host && <span className="team-badge-host">Host</span>}
                  </div>

                  {isHost && !member.is_host && (
                    <button
                      type="button"
                      className="team-btn-secondary"
                      style={{ minHeight: '44px', padding: '6px 14px' }}
                      aria-label={`Remove ${member.name} from the team`}
                      onClick={() => {
                        setTargetMember(member);
                        setModalType('remove');
                      }}
                      disabled={actionInProgress}
                    >
                      Remove
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 7. Applicants (Host only) */}
        {isHost && (
          <section className="team-detail-card" aria-label="Applicant requests">
            <h2 className="team-detail-heading">Applicants ({applicants.length})</h2>
            {applicants.length === 0 ? (
              <p style={{ margin: 0, color: '#5B7270', fontStyle: 'italic' }}>
                No applicants yet.
              </p>
            ) : (
              <div className="team-roster-list">
                {applicants.map((app) => {
                  const appYear = app.year
                    ? `Year ${String(app.year).replace(/[^0-9]/g, '') || app.year}`
                    : '';
                  const appDeptYear = [
                    app.department,
                    appYear,
                    formatRelativeTime(app.applied_at || app.appliedAt),
                  ]
                    .filter(Boolean)
                    .join(' · ');
                  return (
                    <div key={app.id || app._id} className="team-roster-item">
                      <div className="team-roster-user-info">
                        <Avatar
                          src={app.avatar}
                          name={app.name}
                          className="team-card-avatar"
                        />
                        <div>
                          <strong>{app.name}</strong>
                          <div style={{ fontSize: '12px', color: '#5B7270' }}>
                            {appDeptYear}
                          </div>
                          {app.skills?.length > 0 && (
                            <div
                              style={{ display: 'flex', gap: '4px', marginTop: '4px' }}
                            >
                              {app.skills.map((sk) => (
                                <span
                                  key={sk}
                                  className="team-skill-tag"
                                  style={{ fontSize: '12px' }}
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="team-applicant-actions">
                        {isFull ? (
                          <span style={{ fontSize: '12px', color: '#5B7270' }}>
                            Team full
                          </span>
                        ) : app.in_three_teams ? (
                          <span style={{ fontSize: '12px', color: '#D97706' }}>
                            Already in 3 teams
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="team-btn-primary"
                            style={{ minHeight: '44px', padding: '6px 16px' }}
                            onClick={() => admit(app.id || app._id)}
                            disabled={actionInProgress}
                          >
                            Admit
                          </button>
                        )}
                        <button
                          type="button"
                          className="team-btn-secondary"
                          style={{ minHeight: '44px', padding: '6px 14px' }}
                          onClick={() => decline(app.id || app._id)}
                          disabled={actionInProgress}
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Confirm Modals */}
      <ConfirmModal
        open={modalType === 'leave'}
        title="Leave team?"
        message={`Leave ${postData.title}? You'll need to ask again to rejoin.`}
        confirmLabel="Leave team"
        danger
        onConfirm={handleLeaveConfirm}
        onCancel={() => setModalType(null)}
      />

      <ConfirmModal
        open={modalType === 'delete'}
        title="Delete this team request?"
        message={`Delete this team request? ${postData.member_count ?? postData.memberCount ?? 1} members will lose their spot.`}
        confirmLabel="Delete request"
        danger
        onConfirm={handleDeleteConfirm}
        onCancel={() => setModalType(null)}
      />

      <ConfirmModal
        open={modalType === 'remove' && Boolean(targetMember)}
        title="Remove member?"
        message={`Remove ${targetMember?.name} from the team?`}
        confirmLabel="Remove member"
        danger
        onConfirm={handleRemoveConfirm}
        onCancel={() => {
          setModalType(null);
          setTargetMember(null);
        }}
      />

      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
    </section>
  );
}
