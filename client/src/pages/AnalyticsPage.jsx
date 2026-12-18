import React, { useEffect, useState } from 'react';
import { dbmsApi } from '../api/dbmsApi.js';
import { DataState } from '../components/DataState.jsx';
import SvgBarChart from '../components/SvgBarChart.jsx';

const CHART_CONFIG = {
  'supply-demand': { labelKey: 'category_name', valueKey: 'teach_posts', secondaryKey: 'learn_posts' },
  'confirmation-rate': { labelKey: 'department_name', valueKey: 'confirmation_rate_pct' },
  'unmet-demand': { labelKey: 'category_name', valueKey: 'unmet_learn_posts' },
  'cross-dept-teams': { labelKey: 'event_name', valueKey: 'cross_dept_pct' },
  'participation-cohort': { labelKey: 'department_name', valueKey: 'participation_pct' },
  'mentoring-flow': { labelKey: 'requester_year', valueKey: 'request_count', secondaryKey: 'confirmed_count' },
  'peer-learning-hours': { labelKey: 'category_name', valueKey: 'hours_delivered' },
  'team-fill-rate': { labelKey: 'event_month', valueKey: 'avg_fill_rate_pct' },
  'activity-weekday': { labelKey: 'weekday_name', valueKey: 'total_actions' },
  'top-skills-dept': { labelKey: 'skill_name', valueKey: 'request_count' },
};

function ResultTable({ rows = [] }) {
  if (!rows.length) return <p className="text-meta">No rows returned.</p>;
  const cols = Object.keys(rows[0]);
  return (
    <div className="dbms-table-wrap">
      <table className="dbms-table">
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 15).map((r, idx) => (
            <tr key={idx}>
              {cols.map((c) => (
                <td key={c}>{String(r[c] ?? '')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AnalyticsPage() {
  const [tab, setTab] = useState('insights');
  const [analytics, setAnalytics] = useState(null);
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openSql, setOpenSql] = useState({});

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [aRes, qRes] = await Promise.all([dbmsApi.analytics.list(), dbmsApi.queries.list()]);
      setAnalytics(aRes.data);
      setQueries(qRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleSql = (key) => {
    setOpenSql((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="dbms-page">
      <header className="dbms-page-header">
        <div>
          <h1 className="text-page-title">SQL Data Analytics &amp; Insights</h1>
          <p className="text-body dbms-page-subtitle">
            10 predefined SQL insights with societal &amp; sustainability links, plus 15 SQL query demonstrations.
          </p>
        </div>
      </header>

      <div className="dbms-tabs" role="tablist" aria-label="Analytics sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'insights'}
          className={`dbms-tab text-button${tab === 'insights' ? ' is-active' : ''}`}
          onClick={() => setTab('insights')}
        >
          10 Insights
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'queries'}
          className={`dbms-tab text-button${tab === 'queries' ? ' is-active' : ''}`}
          onClick={() => setTab('queries')}
        >
          15 SQL Queries
        </button>
      </div>

      <DataState loading={loading} error={error} empty={!analytics} onRetry={load}>
        {tab === 'insights' && analytics && (
          <>
            <section className="dbms-stats-grid" aria-label="Headline analytics metrics">
              <div className="dbms-stat-card">
                <span className="text-meta">Total Students</span>
                <span className="dbms-stat-value">{analytics.summary?.total_students ?? 0}</span>
              </div>
              <div className="dbms-stat-card">
                <span className="text-meta">Skill Posts</span>
                <span className="dbms-stat-value">{analytics.summary?.total_skill_posts ?? 0}</span>
              </div>
              <div className="dbms-stat-card">
                <span className="text-meta">Peer-Learning Hours</span>
                <span className="dbms-stat-value">{analytics.summary?.completed_hours ?? 0}h</span>
              </div>
              <div className="dbms-stat-card">
                <span className="text-meta">Cross-Dept Teams</span>
                <span className="dbms-stat-value">{analytics.summary?.cross_dept_pct ?? 0}%</span>
              </div>
            </section>

            <div className="dbms-form">
              {analytics.insights.map((insight) => {
                const chartCfg = CHART_CONFIG[insight.id];
                const isSqlOpen = Boolean(openSql[insight.id]);
                return (
                  <article key={insight.id} className="dbms-card">
                    <div className="dbms-page-header">
                      <div>
                        <span className="dbms-badge dbms-badge--success">{insight.sdgBadge}</span>
                        <h2 className="text-section-heading">
                          {insight.number}. {insight.title}
                        </h2>
                        <p className="text-body">{insight.question}</p>
                      </div>
                      <button
                        type="button"
                        className="dbms-btn dbms-btn--secondary dbms-btn--sm"
                        aria-expanded={isSqlOpen}
                        onClick={() => toggleSql(insight.id)}
                      >
                        {isSqlOpen ? 'Hide SQL' : 'Show SQL'}
                      </button>
                    </div>

                    {chartCfg && (
                      <SvgBarChart
                        title={insight.title}
                        rows={insight.rows}
                        labelKey={chartCfg.labelKey}
                        valueKey={chartCfg.valueKey}
                        secondaryKey={chartCfg.secondaryKey}
                      />
                    )}

                    <ResultTable rows={insight.rows} />

                    <p className="text-small">{insight.interpretation}</p>
                    <p className="text-meta">
                      <strong>Societal / Sustainability Aspect:</strong> {insight.societalLink}
                    </p>

                    {isSqlOpen && (
                      <pre className="dbms-sql-box">
                        <code>{insight.sql}</code>
                      </pre>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}

        {tab === 'queries' && (
          <div className="dbms-form">
            {queries.map((q) => {
              const key = `q-${q.id}`;
              const isSqlOpen = Boolean(openSql[key]);
              return (
                <article key={q.id} className="dbms-card">
                  <div className="dbms-page-header">
                    <div>
                      <span className="dbms-badge">{q.concept}</span>
                      <h2 className="text-section-heading">{q.title}</h2>
                    </div>
                    <button
                      type="button"
                      className="dbms-btn dbms-btn--secondary dbms-btn--sm"
                      aria-expanded={isSqlOpen}
                      onClick={() => toggleSql(key)}
                    >
                      {isSqlOpen ? 'Hide SQL' : 'Show SQL'}
                    </button>
                  </div>
                  {isSqlOpen && (
                    <pre className="dbms-sql-box">
                      <code>{q.sql}</code>
                    </pre>
                  )}
                  <ResultTable rows={q.rows} />
                </article>
              );
            })}
          </div>
        )}
      </DataState>
    </div>
  );
}
