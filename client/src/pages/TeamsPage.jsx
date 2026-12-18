import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { dbmsApi } from '../api/dbmsApi.js';
import { useActingAs } from '../context/ActingAsContext.jsx';
import { useResourceList } from '../hooks/useResourceList.js';
import { DataState } from '../components/DataState.jsx';
import Dialog from '../components/Dialog.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import SqlPanel from '../components/SqlPanel.jsx';

export default function TeamsPage() {
  const { showToast } = useOutletContext();
  const { actingStudentId } = useActingAs();
  const [skills, setSkills] = useState([]);

  const { items, pagination, params, loading, error, sqlInfo, setSqlInfo, updateParams, reload } =
    useResourceList(dbmsApi.teamPosts.list, { limit: 12, sort: 'newest' });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    title: '',
    event_name: '',
    event_date: '2027-02-15',
    apply_by: '2027-02-10',
    event_location: '',
    description: '',
    team_size: 4,
    status: 'open',
    skill_ids: [],
  });
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    dbmsApi.skills.list({ limit: 100 }).then((r) => setSkills(r.data || [])).catch(() => {});
  }, []);

  const openNew = () => {
    setEditing(null);
    setForm({
      title: '',
      event_name: '',
      event_date: '2027-02-15',
      apply_by: '2027-02-10',
      event_location: '',
      description: '',
      team_size: 4,
      status: 'open',
      skill_ids: [],
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = async (team) => {
    setEditing(team);
    setFormError('');
    try {
      const detail = await dbmsApi.teamPosts.getById(team.team_post_id);
      setForm({
        title: team.title,
        event_name: team.event_name,
        event_date: String(team.event_date).slice(0, 10),
        apply_by: String(team.apply_by).slice(0, 10),
        event_location: team.event_location || '',
        description: team.description,
        team_size: Number(team.team_size),
        status: team.status,
        skill_ids: (detail.data?.skills || []).map((s) => s.skill_id),
      });
      setFormOpen(true);
    } catch (err) {
      showToast(err.message);
    }
  };

  const toggleSkill = (sid) => {
    setForm((prev) => ({
      ...prev,
      skill_ids: prev.skill_ids.includes(sid)
        ? prev.skill_ids.filter((id) => id !== sid)
        : [...prev.skill_ids, sid],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      let res;
      if (editing) {
        res = await dbmsApi.teamPosts.update(editing.team_post_id, {
          title: form.title,
          event_name: form.event_name,
          event_date: form.event_date,
          apply_by: form.apply_by,
          event_location: form.event_location,
          description: form.description,
          team_size: Number(form.team_size),
          status: form.status,
        });
        await dbmsApi.teamPosts.replaceSkills(editing.team_post_id, form.skill_ids);
      } else {
        if (!actingStudentId) throw new Error('Select an Acting-as student first.');
        res = await dbmsApi.teamPosts.create({
          host_id: Number(actingStudentId),
          title: form.title,
          event_name: form.event_name,
          event_date: form.event_date,
          apply_by: form.apply_by,
          event_location: form.event_location,
          description: form.description,
          team_size: Number(form.team_size),
          status: form.status,
          skill_ids: form.skill_ids,
        });
      }
      if (res.sql) setSqlInfo({ operation: editing ? 'UPDATE' : 'CREATE', sql: res.sql, params: res.params });
      setFormOpen(false);
      showToast(editing ? 'Team updated.' : 'Team created.');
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
      const res = await dbmsApi.teamPosts.remove(deleteTarget.team_post_id);
      if (res.sql) setSqlInfo({ operation: 'DELETE', sql: res.sql, params: res.params });
      setDeleteTarget(null);
      showToast('Team deleted.');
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
          <h1 className="text-page-title">Teams</h1>
          <p className="text-body dbms-page-subtitle">
            Event team formation with live roster counts from v_team_roster and transactional admission.
          </p>
        </div>
        <button type="button" className="dbms-btn dbms-btn--primary text-button" onClick={openNew}>
          New Team
        </button>
      </header>

      <div className="dbms-toolbar">
        <input
          type="search"
          className="dbms-input dbms-grow"
          placeholder="Search team title, event, or description..."
          aria-label="Search teams"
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
          <option value="open">Open</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      <DataState loading={loading} error={error} empty={items.length === 0} onRetry={reload}>
        <div className="dbms-grid">
          {items.map((team) => (
            <article key={team.team_post_id} className="dbms-card">
              <div className="dbms-actions">
                <span className="dbms-badge">{team.event_name}</span>
                <span className={`dbms-badge ${team.spots_left > 0 ? 'dbms-badge--success' : 'dbms-badge--warning'}`}>
                  {team.filled_slots}/{team.team_size} ({team.spots_left} left)
                </span>
              </div>
              <Link to={`/teams/${team.team_post_id}`} className="text-card-title">
                {team.title}
              </Link>
              <p className="text-small">{team.description}</p>
              {team.skills_list && <p className="text-meta">Required: {team.skills_list}</p>}
              <p className="text-meta">
                Host: {team.host_name} · Event: {String(team.event_date).slice(0, 10)}
              </p>
              <div className="dbms-actions">
                <Link to={`/teams/${team.team_post_id}`} className="dbms-btn dbms-btn--secondary dbms-btn--sm">
                  Roster &amp; Apply
                </Link>
                <button
                  type="button"
                  className="dbms-btn dbms-btn--secondary dbms-btn--sm"
                  onClick={() => openEdit(team)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="dbms-btn dbms-btn--danger dbms-btn--sm"
                  onClick={() => setDeleteTarget(team)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="dbms-pagination">
          <span className="text-meta">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} teams)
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
        title={editing ? 'Edit Team' : 'New Team'}
        size="form"
        busy={busy}
      >
        <form className="dbms-form" onSubmit={handleSubmit}>
          <div className="dbms-field">
            <label htmlFor="tp-title" className="text-label">
              Team Title
            </label>
            <input
              id="tp-title"
              className="dbms-input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="tp-event" className="text-label">
              Event Name
            </label>
            <input
              id="tp-event"
              className="dbms-input"
              value={form.event_name}
              onChange={(e) => setForm({ ...form, event_name: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="tp-date" className="text-label">
              Event Date (YYYY-MM-DD)
            </label>
            <input
              id="tp-date"
              type="date"
              className="dbms-input"
              value={form.event_date}
              onChange={(e) => setForm({ ...form, event_date: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="tp-applyby" className="text-label">
              Apply By (YYYY-MM-DD, &lt;= Event Date)
            </label>
            <input
              id="tp-applyby"
              type="date"
              className="dbms-input"
              value={form.apply_by}
              onChange={(e) => setForm({ ...form, apply_by: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="tp-size" className="text-label">
              Team Size (2-10, includes host)
            </label>
            <input
              id="tp-size"
              type="number"
              min="2"
              max="10"
              className="dbms-input"
              value={form.team_size}
              onChange={(e) => setForm({ ...form, team_size: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="tp-loc" className="text-label">
              Location
            </label>
            <input
              id="tp-loc"
              className="dbms-input"
              value={form.event_location}
              onChange={(e) => setForm({ ...form, event_location: e.target.value })}
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="tp-desc" className="text-label">
              Description (min 10 chars)
            </label>
            <textarea
              id="tp-desc"
              className="dbms-textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <span className="text-label">Required Skills</span>
            <div className="dbms-chip-grid">
              {skills.map((sk) => (
                <label key={sk.skill_id} className="dbms-chip-check">
                  <input
                    type="checkbox"
                    checked={form.skill_ids.includes(sk.skill_id)}
                    onChange={() => toggleSkill(sk.skill_id)}
                  />
                  <span>{sk.name}</span>
                </label>
              ))}
            </div>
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
        title="Delete Team Post"
        message={`Delete "${deleteTarget?.title}"? All required skill tags and member applications will cascade delete.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
