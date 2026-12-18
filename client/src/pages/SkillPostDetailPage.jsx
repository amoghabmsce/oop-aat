import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { dbmsApi } from '../api/dbmsApi.js';
import { useActingAs } from '../context/ActingAsContext.jsx';
import { DataState } from '../components/DataState.jsx';
import Dialog from '../components/Dialog.jsx';
import SqlPanel from '../components/SqlPanel.jsx';

export default function SkillPostDetailPage() {
  const { id } = useParams();
  const { showToast } = useOutletContext();
  const { actingStudentId } = useActingAs();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sqlInfo, setSqlInfo] = useState(null);

  const [reqMessage, setReqMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const [sessModalReq, setSessModalReq] = useState(null);
  const [sessForm, setSessForm] = useState({ start_at: '', end_at: '', place: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dbmsApi.skillPosts.getById(id);
      setPost(res.data);
      if (res.sql) setSqlInfo({ operation: 'READ', sql: res.sql, params: res.params });
    } catch (err) {
      setError(err.message || 'Failed to load skill post.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!actingStudentId) {
      showToast('Select an Acting-as student first.');
      return;
    }
    setBusy(true);
    try {
      const res = await dbmsApi.skillRequests.create({
        post_id: Number(id),
        from_student_id: Number(actingStudentId),
        message: reqMessage,
      });
      if (res.sql) setSqlInfo({ operation: 'CREATE', sql: res.sql, params: res.params });
      setReqMessage('');
      showToast('Skill request sent.');
      load();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateReqStatus = async (requestId, status) => {
    setBusy(true);
    try {
      const res = await dbmsApi.skillRequests.updateStatus(requestId, status);
      if (res.sql) setSqlInfo({ operation: 'UPDATE', sql: res.sql, params: res.params });
      showToast(`Request marked ${status}.`);
      load();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleScheduleSession = async (e) => {
    e.preventDefault();
    if (!sessModalReq) return;
    setBusy(true);
    try {
      const res = await dbmsApi.skillSessions.create({
        request_id: sessModalReq.request_id,
        start_at: sessForm.start_at,
        end_at: sessForm.end_at,
        place: sessForm.place,
      });
      if (res.sql) setSqlInfo({ operation: 'CREATE', sql: res.sql, params: res.params });
      setSessModalReq(null);
      showToast('Session scheduled.');
      load();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="dbms-page">
      <div className="dbms-actions">
        <Link to="/skill-share" className="dbms-btn dbms-btn--secondary dbms-btn--sm">
          Back to Skill Share
        </Link>
      </div>

      <DataState loading={loading} error={error} empty={!post} onRetry={load}>
        {post && (
          <>
            <section className="dbms-card">
              <div className="dbms-actions">
                <span className="dbms-badge">{post.post_type}</span>
                <span className="dbms-badge">{post.status}</span>
                <span className="text-meta">{post.category_name}</span>
              </div>
              <h1 className="text-page-title">{post.title}</h1>
              <p className="text-body">{post.description}</p>
              <p className="text-meta">
                Author: {post.author_name} ({post.department_name}, {post.author_year}) · Availability: {post.availability || 'Flexible'}
              </p>
              <div className="dbms-actions">
                {(post.skills || []).map((sk) => (
                  <span key={sk.skill_id} className="dbms-badge">
                    {sk.name}
                  </span>
                ))}
              </div>
            </section>

            <section className="dbms-card" aria-label="Send a skill request">
              <h2 className="text-section-heading">Request This Skill</h2>
              <form className="dbms-form" onSubmit={handleSendRequest}>
                <div className="dbms-field">
                  <label htmlFor="req-msg" className="text-label">
                    Message (trigger blocks self-requests &amp; &gt;5 pending requests)
                  </label>
                  <input
                    id="req-msg"
                    className="dbms-input"
                    value={reqMessage}
                    onChange={(e) => setReqMessage(e.target.value)}
                    placeholder="Share your learning goal or availability..."
                  />
                </div>
                <div>
                  <button type="submit" className="dbms-btn dbms-btn--primary" disabled={busy}>
                    Send Request
                  </button>
                </div>
              </form>
            </section>

            <section className="dbms-card" aria-label="Requests on this post">
              <h2 className="text-section-heading">Requests ({post.requests?.length || 0})</h2>
              {post.requests?.length === 0 ? (
                <p className="text-meta">No requests yet.</p>
              ) : (
                <div className="dbms-table-wrap">
                  <table className="dbms-table">
                    <thead>
                      <tr>
                        <th>Requester</th>
                        <th>Message</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {post.requests.map((req) => (
                        <tr key={req.request_id}>
                          <td>
                            {req.requester_name} ({req.requester_year})
                          </td>
                          <td>{req.message}</td>
                          <td>
                            <span className="dbms-badge">{req.status}</span>
                          </td>
                          <td>
                            <div className="dbms-actions">
                              {req.status === 'pending' && (
                                <>
                                  <button
                                    type="button"
                                    className="dbms-btn dbms-btn--primary dbms-btn--sm"
                                    onClick={() => handleUpdateReqStatus(req.request_id, 'confirmed')}
                                    disabled={busy}
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    className="dbms-btn dbms-btn--danger dbms-btn--sm"
                                    onClick={() => handleUpdateReqStatus(req.request_id, 'declined')}
                                    disabled={busy}
                                  >
                                    Decline
                                  </button>
                                </>
                              )}
                              {req.status === 'confirmed' && !req.session_id && (
                                <button
                                  type="button"
                                  className="dbms-btn dbms-btn--secondary dbms-btn--sm"
                                  onClick={() => {
                                    setSessModalReq(req);
                                    setSessForm({
                                      start_at: '2026-12-22 15:00:00',
                                      end_at: '2026-12-22 16:00:00',
                                      place: 'Central Library Study Room 2',
                                    });
                                  }}
                                >
                                  Schedule Session
                                </button>
                              )}
                              {req.session_id && (
                                <span className="dbms-badge dbms-badge--success">Session #{req.session_id}</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </DataState>

      <SqlPanel sqlInfo={sqlInfo} />

      <Dialog
        open={Boolean(sessModalReq)}
        onClose={() => !busy && setSessModalReq(null)}
        title="Schedule Learning Session"
        size="form"
        busy={busy}
      >
        <form className="dbms-form" onSubmit={handleScheduleSession}>
          <div className="dbms-field">
            <label htmlFor="s-start" className="text-label">
              Start (YYYY-MM-DD HH:MM:SS)
            </label>
            <input
              id="s-start"
              className="dbms-input"
              value={sessForm.start_at}
              onChange={(e) => setSessForm({ ...sessForm, start_at: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="s-end" className="text-label">
              End (YYYY-MM-DD HH:MM:SS)
            </label>
            <input
              id="s-end"
              className="dbms-input"
              value={sessForm.end_at}
              onChange={(e) => setSessForm({ ...sessForm, end_at: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="s-place" className="text-label">
              Place
            </label>
            <input
              id="s-place"
              className="dbms-input"
              value={sessForm.place}
              onChange={(e) => setSessForm({ ...sessForm, place: e.target.value })}
              required
            />
          </div>
          <div className="dbms-actions">
            <button
              type="button"
              className="dbms-btn dbms-btn--secondary"
              onClick={() => setSessModalReq(null)}
              disabled={busy}
            >
              Cancel
            </button>
            <button type="submit" className="dbms-btn dbms-btn--primary" disabled={busy}>
              Schedule
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
