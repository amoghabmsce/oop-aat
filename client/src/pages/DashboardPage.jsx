import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dbmsApi } from '../api/dbmsApi.js';
import { DataState } from '../components/DataState.jsx';
import SqlPanel from '../components/SqlPanel.jsx';

const TABLE_LABELS = [
  ['departments', 'Departments'],
  ['students', 'Students'],
  ['skill_categories', 'Skill Categories'],
  ['skills', 'Skills'],
  ['skill_posts', 'Skill Posts'],
  ['skill_post_skills', 'Post Skills (M:N)'],
  ['skill_requests', 'Skill Requests'],
  ['skill_sessions', 'Skill Sessions'],
  ['team_posts', 'Team Posts'],
  ['team_post_skills', 'Team Skills (M:N)'],
  ['team_members', 'Team Members'],
];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [sqlInfo, setSqlInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dbmsApi.dashboard();
      setData(res.data);
      if (res.sql) setSqlInfo({ operation: 'READ', sql: res.sql, params: res.params });
    } catch (err) {
      setError(err.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="dbms-page">
      <header className="dbms-page-header">
        <div>
          <h1 className="text-page-title">Dashboard</h1>
          <p className="text-body dbms-page-subtitle">
            Live MySQL 8 table counts and newest peer-learning &amp; team activity.
          </p>
        </div>
        <div className="dbms-actions">
          <Link to="/skill-share" className="dbms-btn dbms-btn--primary text-button">
            Browse Skill Share
          </Link>
          <Link to="/analytics" className="dbms-btn dbms-btn--secondary text-button">
            View SQL Analytics
          </Link>
        </div>
      </header>

      <DataState loading={loading} error={error} empty={!data} onRetry={load}>
        {data && (
          <>
            <section aria-label="Database table counts">
              <h2 className="text-section-heading">Table Row Counts (SELECT COUNT)</h2>
              <div className="dbms-stats-grid">
                {TABLE_LABELS.map(([key, label]) => (
                  <div key={key} className="dbms-stat-card">
                    <span className="text-meta">{label}</span>
                    <span className="dbms-stat-value">{data.counts?.[key] ?? 0}</span>
                  </div>
                ))}
              </div>
            </section>

            <div className="dbms-grid">
              <section className="dbms-card" aria-label="Newest skill posts">
                <div className="dbms-page-header">
                  <h2 className="text-section-heading">5 Newest Skill Posts</h2>
                  <Link to="/skill-share" className="text-label">
                    View all
                  </Link>
                </div>
                {data.newestSkillPosts.length === 0 ? (
                  <p className="text-meta">No skill posts yet.</p>
                ) : (
                  <div className="dbms-form">
                    {data.newestSkillPosts.map((post) => (
                      <div key={post.post_id} className="dbms-card">
                        <div className="dbms-actions">
                          <span className="dbms-badge">
                            {post.post_type === 'teach' ? 'Teach' : 'Learn'}
                          </span>
                          <span className="text-meta">{post.category_name}</span>
                        </div>
                        <Link to={`/skill-share/${post.post_id}`} className="text-card-title">
                          {post.title}
                        </Link>
                        <span className="text-meta">By {post.author_name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="dbms-card" aria-label="Newest team posts">
                <div className="dbms-page-header">
                  <h2 className="text-section-heading">5 Newest Team Posts</h2>
                  <Link to="/teams" className="text-label">
                    View all
                  </Link>
                </div>
                {data.newestTeamPosts.length === 0 ? (
                  <p className="text-meta">No team posts yet.</p>
                ) : (
                  <div className="dbms-form">
                    {data.newestTeamPosts.map((team) => (
                      <div key={team.team_post_id} className="dbms-card">
                        <div className="dbms-actions">
                          <span className="dbms-badge">{team.event_name}</span>
                          <span className="text-meta">
                            {team.filled_slots}/{team.team_size} filled
                          </span>
                        </div>
                        <Link to={`/teams/${team.team_post_id}`} className="text-card-title">
                          {team.title}
                        </Link>
                        <span className="text-meta">Host: {team.host_name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </DataState>

      <SqlPanel sqlInfo={sqlInfo} />
    </div>
  );
}
