import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { dbmsApi } from '../api/dbmsApi.js';
import { useActingAs } from '../context/ActingAsContext.jsx';
import { DataState } from '../components/DataState.jsx';
import SqlPanel from '../components/SqlPanel.jsx';

export default function TeamDetailPage() {
  const { id } = useParams();
  const { showToast } = useOutletContext();
  const { actingStudentId } = useActingAs();
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sqlInfo, setSqlInfo] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dbmsApi.teamPosts.getById(id);
      setTeam(res.data);
      if (res.sql) setSqlInfo({ operation: 'READ', sql: res.sql, params: res.params });
    } catch (err) {
      setError(err.message || 'Failed to load team.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApply = async () => {
    if (!actingStudentId) {
      showToast('Select an Acting-as student first.');
      return;
    }
    setBusy(true);
    try {
      const res = await dbmsApi.teamMembers.apply(Number(id), Number(actingStudentId));
      if (res.sql) setSqlInfo({ operation: 'CREATE', sql: res.sql, params: res.params });
      showToast('Application submitted.');
      load();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAction = async (studentId, action) => {
    setBusy(true);
    try {
      const res = await dbmsApi.teamMembers.updateStatus(Number(id), studentId, action);
      if (res.sql) setSqlInfo({ operation: 'UPDATE', sql: res.sql, params: res.params });
      showToast(action === 'admit' ? 'Member admitted via sp_admit_member.' : 'Applicant declined.');
      load();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (studentId) => {
    setBusy(true);
    try {
      const res = await dbmsApi.teamMembers.remove(Number(id), studentId);
      if (res.sql) setSqlInfo({ operation: 'DELETE', sql: res.sql, params: res.params });
      showToast('Member removed.');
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
        <Link to="/teams" className="dbms-btn dbms-btn--secondary dbms-btn--sm">
          Back to Teams
        </Link>
      </div>

      <DataState loading={loading} error={error} empty={!team} onRetry={load}>
        {team && (
          <>
            <section className="dbms-card">
              <div className="dbms-actions">
                <span className="dbms-badge">{team.event_name}</span>
                <span className={`dbms-badge ${team.spots_left > 0 ? 'dbms-badge--success' : 'dbms-badge--warning'}`}>
                  {team.filled_slots}/{team.team_size} filled · {team.spots_left} spots left
                </span>
                <span className="dbms-badge">{team.status}</span>
              </div>
              <h1 className="text-page-title">{team.title}</h1>
              <p className="text-body">{team.description}</p>
              <p className="text-meta">
                Host: {team.host_name} ({team.host_department}) · Event: {String(team.event_date).slice(0, 10)} · Apply by: {String(team.apply_by).slice(0, 10)}
              </p>
              <div className="dbms-actions">
                {(team.skills || []).map((sk) => (
                  <span key={sk.skill_id} className="dbms-badge">
                    {sk.name}
                  </span>
                ))}
              </div>
              <div>
                <button type="button" className="dbms-btn dbms-btn--primary" onClick={handleApply} disabled={busy}>
                  Apply to Join (as Acting Student)
                </button>
              </div>
            </section>

            <section className="dbms-card" aria-label="Team roster and applicants">
              <h2 className="text-section-heading">Roster &amp; Applicants ({team.members?.length || 0})</h2>
              {team.members?.length === 0 ? (
                <p className="text-meta">No applicants yet.</p>
              ) : (
                <div className="dbms-table-wrap">
                  <table className="dbms-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Department</th>
                        <th>Year</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {team.members.map((m) => (
                        <tr key={m.student_id}>
                          <td className="text-label">{m.full_name}</td>
                          <td>{m.department_name}</td>
                          <td>{m.year_of_study}</td>
                          <td>
                            <span className={`dbms-badge ${m.status === 'member' ? 'dbms-badge--success' : ''}`}>
                              {m.status}
                            </span>
                          </td>
                          <td>
                            <div className="dbms-actions">
                              {m.status !== 'member' && (
                                <button
                                  type="button"
                                  className="dbms-btn dbms-btn--primary dbms-btn--sm"
                                  onClick={() => handleAction(m.student_id, 'admit')}
                                  disabled={busy}
                                >
                                  Admit
                                </button>
                              )}
                              {m.status === 'pending' && (
                                <button
                                  type="button"
                                  className="dbms-btn dbms-btn--secondary dbms-btn--sm"
                                  onClick={() => handleAction(m.student_id, 'decline')}
                                  disabled={busy}
                                >
                                  Decline
                                </button>
                              )}
                              <button
                                type="button"
                                className="dbms-btn dbms-btn--danger dbms-btn--sm"
                                onClick={() => handleRemove(m.student_id)}
                                disabled={busy}
                              >
                                Remove
                              </button>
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
    </div>
  );
}
