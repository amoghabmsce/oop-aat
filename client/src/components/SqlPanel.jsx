import React from 'react';

export default function SqlPanel({ sqlInfo }) {
  if (!sqlInfo?.sql) return null;

  return (
    <aside className="dbms-card" aria-label="Executed SQL query">
      <div className="dbms-actions">
        <span className="dbms-badge">{sqlInfo.operation || 'SQL'}</span>
        <span className="text-label">Last executed parameterized SQL</span>
      </div>
      <pre className="dbms-sql-box">
        <code>{sqlInfo.sql}</code>
      </pre>
      {Array.isArray(sqlInfo.params) && sqlInfo.params.length > 0 && (
        <p className="text-meta">Params: {JSON.stringify(sqlInfo.params)}</p>
      )}
    </aside>
  );
}
