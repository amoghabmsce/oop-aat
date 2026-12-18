import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { dbmsApi } from '../api/dbmsApi.js';
import { useResourceList } from '../hooks/useResourceList.js';
import Avatar from '../components/Avatar.jsx';
import { DataState } from '../components/DataState.jsx';
import Dialog from '../components/Dialog.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import SqlPanel from '../components/SqlPanel.jsx';

const YEARS = ['1st', '2nd', '3rd', '4th', 'Postgraduate'];

export default function StudentsPage() {
  const { showToast } = useOutletContext();
  const [departments, setDepartments] = useState([]);
  const { items, pagination, params, loading, error, sqlInfo, setSqlInfo, updateParams, reload } =
    useResourceList(dbmsApi.students.list, { limit: 15, sort: 'name_asc' });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    department_id: '',
    year_of_study: '1st',
    headline: '',
  });
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    dbmsApi.departments
      .list({ limit: 100 })
      .then((res) => setDepartments(res.data || []))
      .catch(() => {});
  }, []);

  const openNew = () => {
    setEditing(null);
    setForm({
      full_name: '',
      email: '',
      department_id: departments[0]?.department_id || '',
      year_of_study: '1st',
      headline: '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (st) => {
    setEditing(st);
    setForm({
      full_name: st.full_name,
      email: st.email,
      department_id: st.department_id,
      year_of_study: st.year_of_study,
      headline: st.headline || '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      const payload = { ...form, department_id: Number(form.department_id) };
      const res = editing
        ? await dbmsApi.students.update(editing.student_id, payload)
        : await dbmsApi.students.create(payload);
      if (res.sql) {
        setSqlInfo({ operation: editing ? 'UPDATE' : 'CREATE', sql: res.sql, params: res.params });
      }
      setFormOpen(false);
      showToast(editing ? 'Student updated.' : 'Student created.');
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
      const res = await dbmsApi.students.remove(deleteTarget.student_id);
      if (res.sql) setSqlInfo({ operation: 'DELETE', sql: res.sql, params: res.params });
      setDeleteTarget(null);
      showToast('Student deleted.');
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
          <h1 className="text-page-title">Students</h1>
          <p className="text-body dbms-page-subtitle">
            Manage fictional student profiles, departments, and academic years.
          </p>
        </div>
        <button type="button" className="dbms-btn dbms-btn--primary text-button" onClick={openNew}>
          New Student
        </button>
      </header>

      <div className="dbms-toolbar">
        <input
          type="search"
          className="dbms-input dbms-grow"
          placeholder="Search name, email, or headline..."
          aria-label="Search students"
          value={params.search || ''}
          onChange={(e) => updateParams({ search: e.target.value })}
        />
        <select
          className="dbms-select"
          aria-label="Filter by department"
          value={params.department_id || ''}
          onChange={(e) => updateParams({ department_id: e.target.value })}
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.department_id} value={d.department_id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          className="dbms-select"
          aria-label="Filter by year"
          value={params.year_of_study || ''}
          onChange={(e) => updateParams({ year_of_study: e.target.value })}
        >
          <option value="">All Years</option>
          {YEARS.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      <DataState loading={loading} error={error} empty={items.length === 0} onRetry={reload}>
        <div className="dbms-table-wrap">
          <table className="dbms-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Department</th>
                <th>Year</th>
                <th>Email</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((st) => (
                <tr key={st.student_id}>
                  <td>
                    <div className="dbms-actions">
                      <Avatar name={st.full_name} size={32} />
                      <div>
                        <div className="text-label">{st.full_name}</div>
                        <div className="text-meta">{st.headline}</div>
                      </div>
                    </div>
                  </td>
                  <td>{st.department_name}</td>
                  <td>
                    <span className="dbms-badge">{st.year_of_study}</span>
                  </td>
                  <td className="text-meta">{st.email}</td>
                  <td>
                    <div className="dbms-actions">
                      <button
                        type="button"
                        className="dbms-btn dbms-btn--secondary dbms-btn--sm"
                        onClick={() => openEdit(st)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="dbms-btn dbms-btn--danger dbms-btn--sm"
                        onClick={() => setDeleteTarget(st)}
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
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} students)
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
        title={editing ? 'Edit Student' : 'New Student'}
        size="form"
        busy={busy}
      >
        <form className="dbms-form" onSubmit={handleSubmit}>
          <div className="dbms-field">
            <label htmlFor="st-name" className="text-label">
              Full Name
            </label>
            <input
              id="st-name"
              className="dbms-input"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="st-email" className="text-label">
              Email (@example.invalid)
            </label>
            <input
              id="st-email"
              type="email"
              className="dbms-input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div className="dbms-field">
            <label htmlFor="st-dept" className="text-label">
              Department
            </label>
            <select
              id="st-dept"
              className="dbms-select"
              value={form.department_id}
              onChange={(e) => setForm({ ...form, department_id: e.target.value })}
              required
            >
              {departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="dbms-field">
            <label htmlFor="st-year" className="text-label">
              Year of Study
            </label>
            <select
              id="st-year"
              className="dbms-select"
              value={form.year_of_study}
              onChange={(e) => setForm({ ...form, year_of_study: e.target.value })}
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div className="dbms-field">
            <label htmlFor="st-headline" className="text-label">
              Headline
            </label>
            <input
              id="st-headline"
              className="dbms-input"
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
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
              {busy ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Student"
        message={`Delete "${deleteTarget?.full_name}"? This also deletes their skill posts, requests, sessions, and team memberships in a transaction.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
