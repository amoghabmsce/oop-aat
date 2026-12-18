import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { dbmsApi } from '../api/dbmsApi.js';
import { useResourceList } from '../hooks/useResourceList.js';
import { DataState } from '../components/DataState.jsx';
import Dialog from '../components/Dialog.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import SqlPanel from '../components/SqlPanel.jsx';

const TABS = [
  { key: 'departments', label: 'Departments', idKey: 'department_id', api: dbmsApi.departments },
  { key: 'skill_categories', label: 'Skill Categories', idKey: 'category_id', api: dbmsApi.skillCategories },
  { key: 'skills', label: 'Skills', idKey: 'skill_id', api: dbmsApi.skills },
];

export default function LookupsPage() {
  const { showToast } = useOutletContext();
  const [activeTab, setActiveTab] = useState('departments');
  const current = TABS.find((t) => t.key === activeTab) || TABS[0];

  const { items, pagination, params, loading, error, sqlInfo, setSqlInfo, updateParams, reload } =
    useResourceList(current.api.list, { limit: 20 });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [nameInput, setNameInput] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const openNew = () => {
    setEditing(null);
    setNameInput('');
    setFieldError('');
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setNameInput(item.name);
    setFieldError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (nameInput.trim().length < 2) {
      setFieldError('Name must be at least 2 characters.');
      return;
    }
    setBusy(true);
    setFieldError('');
    try {
      const res = editing
        ? await current.api.update(editing[current.idKey], { name: nameInput.trim() })
        : await current.api.create({ name: nameInput.trim() });
      if (res.sql) {
        setSqlInfo({ operation: editing ? 'UPDATE' : 'CREATE', sql: res.sql, params: res.params });
      }
      setFormOpen(false);
      showToast(`${current.label.slice(0, -1)} saved.`);
      reload();
    } catch (err) {
      setFieldError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const res = await current.api.remove(deleteTarget[current.idKey]);
      if (res.sql) setSqlInfo({ operation: 'DELETE', sql: res.sql, params: res.params });
      setDeleteTarget(null);
      showToast('Record deleted.');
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
          <h1 className="text-page-title">Lookups</h1>
          <p className="text-body dbms-page-subtitle">
            Manage 3NF lookup tables: Departments, Skill Categories, and Skills.
          </p>
        </div>
        <button type="button" className="dbms-btn dbms-btn--primary text-button" onClick={openNew}>
          New {current.label.replace(/ies$/, 'y').replace(/s$/, '')}
        </button>
      </header>

      <div className="dbms-tabs" role="tablist" aria-label="Lookup tables">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`dbms-tab text-button${activeTab === tab.key ? ' is-active' : ''}`}
            onClick={() => {
              setActiveTab(tab.key);
              updateParams({ search: '', page: 1 });
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="dbms-toolbar">
        <input
          type="search"
          className="dbms-input dbms-grow"
          placeholder={`Search ${current.label.toLowerCase()}...`}
          aria-label={`Search ${current.label}`}
          value={params.search || ''}
          onChange={(e) => updateParams({ search: e.target.value })}
        />
      </div>

      <DataState loading={loading} error={error} empty={items.length === 0} onRetry={reload}>
        <div className="dbms-table-wrap">
          <table className="dbms-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item[current.idKey]}>
                  <td>{item[current.idKey]}</td>
                  <td>{item.name}</td>
                  <td>
                    <div className="dbms-actions">
                      <button
                        type="button"
                        className="dbms-btn dbms-btn--secondary dbms-btn--sm"
                        onClick={() => openEdit(item)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="dbms-btn dbms-btn--danger dbms-btn--sm"
                        onClick={() => setDeleteTarget(item)}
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
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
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
        title={editing ? `Edit ${current.label}` : `New ${current.label}`}
        size="form"
        busy={busy}
      >
        <form className="dbms-form" onSubmit={handleSubmit}>
          <div className="dbms-field">
            <label htmlFor="lookup-name" className="text-label">
              Name
            </label>
            <input
              id="lookup-name"
              className="dbms-input"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              required
            />
            {fieldError && <span className="dbms-field-error">{fieldError}</span>}
          </div>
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
        title="Delete Lookup Record"
        message={`Delete "${deleteTarget?.name}"? Deletion is blocked by ON DELETE RESTRICT if referenced by students or posts.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
