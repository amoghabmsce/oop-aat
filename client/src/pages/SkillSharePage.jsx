import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { dbmsApi } from '../api/dbmsApi.js';
import { useActingAs } from '../context/ActingAsContext.jsx';
import { useResourceList } from '../hooks/useResourceList.js';
import { DataState } from '../components/DataState.jsx';
import Dialog from '../components/Dialog.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import SqlPanel from '../components/SqlPanel.jsx';

export default function SkillSharePage() {
  const { showToast } = useOutletContext();
  const { actingStudentId } = useActingAs();
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);

  const { items, pagination, params, loading, error, sqlInfo, setSqlInfo, updateParams, reload } =
    useResourceList(dbmsApi.skillPosts.list, { limit: 12, sort: 'newest' });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    category_id: '',
    post_type: 'teach',
    title: '',
    description: '',
    availability: '',
    status: 'open',
    skill_ids: [],
  });
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    dbmsApi.skillCategories.list({ limit: 100 }).then((r) => setCategories(r.data || [])).catch(() => {});
    dbmsApi.skills.list({ limit: 100 }).then((r) => setSkills(r.data || [])).catch(() => {});
  }, []);

  const openNew = () => {
    setEditing(null);
    setForm({
      category_id: categories[0]?.category_id || '',
      post_type: 'teach',
      title: '',
      description: '',
      availability: '',
      status: 'open',
      skill_ids: [],
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = async (post) => {
    setEditing(post);
    setFormError('');
    try {
      const detail = await dbmsApi.skillPosts.getById(post.post_id);
      const skillIds = (detail.data?.skills || []).map((s) => s.skill_id);
      setForm({
        category_id: post.category_id,
        post_type: post.post_type,
        title: post.title,
        description: post.description,
        availability: post.availability || '',
        status: post.status,
        skill_ids: skillIds,
      });
      setFormOpen(true);
    } catch (err) {
      showToast(err.message);
    }
  };

  const toggleSkill = (sid) => {
    setForm((prev) => {
      const exists = prev.skill_ids.includes(sid);
      if (exists) return { ...prev, skill_ids: prev.skill_ids.filter((id) => id !== sid) };
      if (prev.skill_ids.length >= 5) return prev;
      return { ...prev, skill_ids: [...prev.skill_ids, sid] };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      let res;
      if (editing) {
        res = await dbmsApi.skillPosts.update(editing.post_id, {
          category_id: Number(form.category_id),
          post_type: form.post_type,
          title: form.title,
          description: form.description,
          availability: form.availability,
          status: form.status,
        });
        await dbmsApi.skillPosts.replaceSkills(editing.post_id, form.skill_ids);
      } else {
        if (!actingStudentId) throw new Error('Select an Acting-as student in the top bar first.');
        res = await dbmsApi.skillPosts.create({
          author_id: Number(actingStudentId),
          category_id: Number(form.category_id),
          post_type: form.post_type,
          title: form.title,
          description: form.description,
          availability: form.availability,
          status: form.status,
          skill_ids: form.skill_ids,
        });
      }
      if (res.sql) setSqlInfo({ operation: editing ? 'UPDATE' : 'CREATE', sql: res.sql, params: res.params });
      setFormOpen(false);
      showToast(editing ? 'Skill post updated.' : 'Skill post created.');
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
      const res = await dbmsApi.skillPosts.remove(deleteTarget.post_id);
      if (res.sql) setSqlInfo({ operation: 'DELETE', sql: res.sql, params: res.params });
      setDeleteTarget(null);
      showToast('Skill post deleted.');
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
          <h1 className="text-page-title">Skill Share</h1>
          <p className="text-body dbms-page-subtitle">
            Browse peer-learning offers and requests, tagged with normalized skills (max 5).
          </p>
        </div>
        <button type="button" className="dbms-btn dbms-btn--primary text-button" onClick={openNew}>
          New Skill Post
        </button>
      </header>

      <div className="dbms-toolbar">
        <input
          type="search"
          className="dbms-input dbms-grow"
          placeholder="Search title or description..."
          aria-label="Search skill posts"
          value={params.search || ''}
          onChange={(e) => updateParams({ search: e.target.value })}
        />
        <select
          className="dbms-select"
          aria-label="Filter by type"
          value={params.post_type || ''}
          onChange={(e) => updateParams({ post_type: e.target.value })}
        >
          <option value="">All Types</option>
          <option value="teach">Teach</option>
          <option value="learn">Learn</option>
        </select>
        <select
          className="dbms-select"
          aria-label="Filter by category"
          value={params.category_id || ''}
          onChange={(e) => updateParams({ category_id: e.target.value })}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.category_id} value={c.category_id}>
              {c.name}
            </option>
          ))}
        </select>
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
          {items.map((post) => (
            <article key={post.post_id} className="dbms-card">
              <div className="dbms-actions">
                <span className={`dbms-badge ${post.post_type === 'teach' ? 'dbms-badge--success' : 'dbms-badge--warning'}`}>
                  {post.post_type === 'teach' ? 'Teach' : 'Learn'}
                </span>
                <span className="dbms-badge">{post.status}</span>
                <span className="text-meta">{post.category_name}</span>
              </div>
              <Link to={`/skill-share/${post.post_id}`} className="text-card-title">
                {post.title}
              </Link>
              <p className="text-small">{post.description}</p>
              {post.skills_list && <p className="text-meta">Skills: {post.skills_list}</p>}
              <p className="text-meta">
                By {post.author_name} ({post.author_year}) · {post.total_requests} requests
              </p>
              <div className="dbms-actions">
                <Link to={`/skill-share/${post.post_id}`} className="dbms-btn dbms-btn--secondary dbms-btn--sm">
                  Details
                </Link>
                <button
                  type="button"
                  className="dbms-btn dbms-btn--secondary dbms-btn--sm"
                  onClick={() => openEdit(post)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="dbms-btn dbms-btn--danger dbms-btn--sm"
                  onClick={() => setDeleteTarget(post)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="dbms-pagination">
          <span className="text-meta">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} posts)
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
        title={editing ? 'Edit Skill Post' : 'New Skill Post'}
        size="form"
        busy={busy}
      >
        <form className="dbms-form" onSubmit={handleSubmit}>
          <div className="dbms-field">
            <label htmlFor="sp-type" className="text-label">
              Type
            </label>
            <select
              id="sp-type"
              className="dbms-select"
              value={form.post_type}
              onChange={(e) => setForm({ ...form, post_type: e.target.value })}
            >
              <option value="teach">Teach (Offer to mentor)</option>
              <option value="learn">Learn (Request a mentor)</option>
            </select>
          </div>
          <div className="dbms-field">
            <label htmlFor="sp-cat" className="text-label">
              Category
            </label>
            <select
              id="sp-cat"
              className="dbms-select"
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
              required
            >
              {categories.map((c) => (
                <option key={c.category_id} value={c.category_id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="dbms-field">
            <label htmlFor="sp-title" className="text-label">
              Title
            </label>
            <input
              id="sp-title"
              className="dbms-input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="sp-desc" className="text-label">
              Description (min 10 chars)
            </label>
            <textarea
              id="sp-desc"
              className="dbms-textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="sp-avail" className="text-label">
              Availability
            </label>
            <input
              id="sp-avail"
              className="dbms-input"
              value={form.availability}
              onChange={(e) => setForm({ ...form, availability: e.target.value })}
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="sp-status" className="text-label">
              Status
            </label>
            <select
              id="sp-status"
              className="dbms-select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </select>
          </div>
          <div className="dbms-field">
            <span className="text-label">Skills (up to 5: {form.skill_ids.length}/5)</span>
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
              {busy ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Skill Post"
        message={`Delete "${deleteTarget?.title}"? Associated skill tags, requests, and sessions will cascade delete.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
