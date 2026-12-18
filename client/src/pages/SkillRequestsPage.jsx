import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { dbmsApi } from '../api/dbmsApi.js';
import { useActingAs } from '../context/ActingAsContext.jsx';
import { useResourceList } from '../hooks/useResourceList.js';
import { DataState } from '../components/DataState.jsx';
import Dialog from '../components/Dialog.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import SqlPanel from '../components/SqlPanel.jsx';

export default function SkillRequestsPage() {
  const { showToast } = useOutletContext();
  const { actingStudentId } = useActingAs();
  const [posts, setPosts] = useState([]);
  const { items, pagination, params, loading, error, sqlInfo, setSqlInfo, updateParams, reload } =
    useResourceList(dbmsApi.skillRequests.list, { limit: 15 });

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ post_id: '', message: '' });
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    dbmsApi.skillPosts.list({ limit: 100, status: 'open' }).then((r) => setPosts(r.data || [])).catch(() => {});
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      if (!actingStudentId) throw new Error('Select an Acting-as student first.');
      const res = await dbmsApi.skillRequests.create({
        post_id: Number(form.post_id),
        from_student_id: Number(actingStudentId),
        message: form.message,
      });
      if (res.sql) setSqlInfo({ operation: 'CREATE', sql: res.sql, params: res.params });
      setFormOpen(false);
      showToast('Request submitted.');
      reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStatus = async (reqId, status) => {
    setBusy(true);
    try {
      const res = await dbmsApi.skillRequests.updateStatus(reqId, status);
      if (res.sql) setSqlInfo({ operation: 'UPDATE', sql: res.sql, params: res.params });
      showToast(`Request ${status}.`);
      reload();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const res = await dbmsApi.skillRequests.remove(deleteTarget.request_id);
      if (res.sql) setSqlInfo({ operation: 'DELETE', sql: res.sql, params: res.params });
      setDeleteTarget(null);
      showToast('Request deleted.');
      reload();
    } catch (err) {
      showToast(err.message);
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="dbms-page">
      <header className="dbms-page-header">
        <div>
          <h1 className="text-page-title">Skill Requests</h1>
          <p className="text-body dbms-page-subtitle">
            Manage peer-learning requests (enforced by trg_skill_requests_before_insert).
          </p>
        </div>
        <button
          type="button"
          className="dbms-btn dbms-btn--primary text-button"
          onClick={() => {
            setForm({ post_id: posts[0]?.post_id || '', message: '' });
            setFormError('');
            setFormOpen(true);
          }}
        >
          New Request
        </button>
      </header>

      <div className="dbms-toolbar">
        <input
          type="search"
          className="dbms-input dbms-grow"
          placeholder="Search post title, requester, or message..."
          aria-label="Search skill requests"
          value={params.search || ''}
          onChange={(e) => updateParams({ search: e.target.value })}
        />
        <select
          className="dbms-select"
          aria-label="Filter by status"
          value={params.status || ''}
          onChange={(e) => updateParams({ status: e.target.value })}
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="declined">Declined</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <DataState loading={loading} error={error} empty={items.length === 0} onRetry={reload}>
        <div className="dbms-table-wrap">
          <table className="dbms-table">
            <thead>
              <tr>
                <th>Post</th>
                <th>Requester</th>
                <th>Author</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((req) => (
                <tr key={req.request_id}>
                  <td>
                    <Link to={`/skill-share/${req.post_id}`} className="text-label">
                      {req.post_title}
                    </Link>
                    <div className="text-meta">{req.message}</div>
                  </td>
                  <td>{req.requester_name}</td>
                  <td>{req.author_name}</td>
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
                            onClick={() => handleStatus(req.request_id, 'confirmed')}
                            disabled={busy}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            className="dbms-btn dbms-btn--secondary dbms-btn--sm"
                            onClick={() => handleStatus(req.request_id, 'declined')}
                            disabled={busy}
                          >
                            Decline
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="dbms-btn dbms-btn--danger dbms-btn--sm"
                        onClick={() => setDeleteTarget(req)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="dbms-pagination">
          <span className="text-meta">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} requests)
          </span>
          <div className="dbms-actions">
            <button
              type="button"
              className="dbms-btn dbms-btn--secondary dbms-btn--sm"
              disabled={pagination.page <= 1}
              onClick={() => updateParams({ page: pagination.page - 1 })}
            >
              Previous
            </button>
            <button
              type="button"
              className="dbms-btn dbms-btn--secondary dbms-btn--sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => updateParams({ page: pagination.page + 1 })}
            >
              Next
            </button>
          </div>
        </div>
      </DataState>

      <SqlPanel sqlInfo={sqlInfo} />

      <Dialog
        open={formOpen}
        onClose={() => !busy && setFormOpen(false)}
        title="New Skill Request"
        size="form"
        busy={busy}
      >
        <form className="dbms-form" onSubmit={handleCreate}>
          <div className="dbms-field">
            <label htmlFor="sr-post" className="text-label">
              Skill Post
            </label>
            <select
              id="sr-post"
              className="dbms-select"
              value={form.post_id}
              onChange={(e) => setForm({ ...form, post_id: e.target.value })}
              required
            >
              {posts.map((p) => (
                <option key={p.post_id} value={p.post_id}>
                  [{p.post_type}] {p.title} — {p.author_name}
                </option>
              ))}
            </select>
          </div>
          <div className="dbms-field">
            <label htmlFor="sr-msg" className="text-label">
              Message
            </label>
            <textarea
              id="sr-msg"
              className="dbms-textarea"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </div>
          {formError && <span className="dbms-field-error">{formError}</span>}
          <div className="dbms-actions">
            <button
              type="button"
              className="dbms-btn dbms-btn--secondary"
              onClick={() => setFormOpen(false)}
              disabled={busy}
            >
              Cancel
            </button>
            <button type="submit" className="dbms-btn dbms-btn--primary" disabled={busy}>
              Submit
            </button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Skill Request"
        message="Delete this skill request? Any linked session will also be deleted."
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
