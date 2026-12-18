import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { dbmsApi } from '../api/dbmsApi.js';
import { useResourceList } from '../hooks/useResourceList.js';
import { DataState } from '../components/DataState.jsx';
import Dialog from '../components/Dialog.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import SqlPanel from '../components/SqlPanel.jsx';

export default function SessionsPage() {
  const { showToast } = useOutletContext();
  const [confirmedRequests, setConfirmedRequests] = useState([]);
  const { items, pagination, params, loading, error, sqlInfo, setSqlInfo, updateParams, reload } =
    useResourceList(dbmsApi.skillSessions.list, { limit: 15 });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    request_id: '',
    start_at: '2026-12-22 14:00:00',
    end_at: '2026-12-22 15:00:00',
    place: 'Central Library Study Room 2',
    status: 'scheduled',
  });
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    dbmsApi.skillRequests
      .list({ limit: 100, status: 'confirmed' })
      .then((r) => setConfirmedRequests((r.data || []).filter((x) => !x.session_id)))
      .catch(() => {});
  }, [items]);

  const openNew = () => {
    setEditing(null);
    setForm({
      request_id: confirmedRequests[0]?.request_id || '',
      start_at: '2026-12-22 14:00:00',
      end_at: '2026-12-22 15:00:00',
      place: 'Central Library Study Room 2',
      status: 'scheduled',
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (sess) => {
    setEditing(sess);
    setForm({
      request_id: sess.request_id,
      start_at: String(sess.start_at).slice(0, 19),
      end_at: String(sess.end_at).slice(0, 19),
      place: sess.place,
      status: sess.status,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      const res = editing
        ? await dbmsApi.skillSessions.update(editing.session_id, {
            start_at: form.start_at,
            end_at: form.end_at,
            place: form.place,
            status: form.status,
          })
        : await dbmsApi.skillSessions.create({
            request_id: Number(form.request_id),
            start_at: form.start_at,
            end_at: form.end_at,
            place: form.place,
            status: form.status,
          });
      if (res.sql) setSqlInfo({ operation: editing ? 'UPDATE' : 'CREATE', sql: res.sql, params: res.params });
      setFormOpen(false);
      showToast(editing ? 'Session updated.' : 'Session scheduled.');
      reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const res = await dbmsApi.skillSessions.remove(deleteTarget.session_id);
      if (res.sql) setSqlInfo({ operation: 'DELETE', sql: res.sql, params: res.params });
      setDeleteTarget(null);
      showToast('Session deleted.');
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
          <h1 className="text-page-title">Sessions</h1>
          <p className="text-body dbms-page-subtitle">
            Scheduled and completed peer-learning sessions (1:1 with confirmed requests).
          </p>
        </div>
        <button type="button" className="dbms-btn dbms-btn--primary text-button" onClick={openNew}>
          New Session
        </button>
      </header>

      <div className="dbms-toolbar">
        <input
          type="search"
          className="dbms-input dbms-grow"
          placeholder="Search place, topic, or student..."
          aria-label="Search sessions"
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
          <option value="scheduled">Scheduled</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <DataState loading={loading} error={error} empty={items.length === 0} onRetry={reload}>
        <div className="dbms-table-wrap">
          <table className="dbms-table">
            <thead>
              <tr>
                <th>Topic</th>
                <th>Participants</th>
                <th>When</th>
                <th>Place</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((sess) => (
                <tr key={sess.session_id}>
                  <td>
                    <div className="text-label">{sess.post_title}</div>
                    <div className="text-meta">{sess.category_name}</div>
                  </td>
                  <td className="text-small">
                    {sess.author_name} ↔ {sess.requester_name}
                  </td>
                  <td className="text-small">
                    {String(sess.start_at).slice(0, 16)} ({sess.duration_minutes}m)
                  </td>
                  <td>{sess.place}</td>
                  <td>
                    <span className={`dbms-badge ${sess.status === 'completed' ? 'dbms-badge--success' : ''}`}>
                      {sess.status}
                    </span>
                  </td>
                  <td>
                    <div className="dbms-actions">
                      <button
                        type="button"
                        className="dbms-btn dbms-btn--secondary dbms-btn--sm"
                        onClick={() => openEdit(sess)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="dbms-btn dbms-btn--danger dbms-btn--sm"
                        onClick={() => setDeleteTarget(sess)}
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
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} sessions)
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
        title={editing ? 'Edit Session' : 'Schedule Session'}
        size="form"
        busy={busy}
      >
        <form className="dbms-form" onSubmit={handleSubmit}>
          {!editing && (
            <div className="dbms-field">
              <label htmlFor="ss-req" className="text-label">
                Confirmed Request
              </label>
              <select
                id="ss-req"
                className="dbms-select"
                value={form.request_id}
                onChange={(e) => setForm({ ...form, request_id: e.target.value })}
                required
              >
                {confirmedRequests.length === 0 ? (
                  <option value="">No unscheduled confirmed requests</option>
                ) : (
                  confirmedRequests.map((r) => (
                    <option key={r.request_id} value={r.request_id}>
                      #{r.request_id} — {r.post_title} ({r.requester_name})
                    </option>
                  ))
                )}
              </select>
            </div>
          )}
          <div className="dbms-field">
            <label htmlFor="ss-start" className="text-label">
              Start At (YYYY-MM-DD HH:MM:SS)
            </label>
            <input
              id="ss-start"
              className="dbms-input"
              value={form.start_at}
              onChange={(e) => setForm({ ...form, start_at: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="ss-end" className="text-label">
              End At (YYYY-MM-DD HH:MM:SS)
            </label>
            <input
              id="ss-end"
              className="dbms-input"
              value={form.end_at}
              onChange={(e) => setForm({ ...form, end_at: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="ss-place" className="text-label">
              Place
            </label>
            <input
              id="ss-place"
              className="dbms-input"
              value={form.place}
              onChange={(e) => setForm({ ...form, place: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="ss-status" className="text-label">
              Status
            </label>
            <select
              id="ss-status"
              className="dbms-select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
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
              Save
            </button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Session"
        message={`Delete session at "${deleteTarget?.place}"?`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
