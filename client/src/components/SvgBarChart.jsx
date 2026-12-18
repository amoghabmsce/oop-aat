import React from 'react';

export default function SvgBarChart({ title, rows = [], labelKey, valueKey, secondaryKey }) {
  if (!rows.length || !labelKey || !valueKey) return null;

  const items = rows.slice(0, 10).map((row) => ({
    label: String(row[labelKey] ?? ''),
    value: Number(row[valueKey]) || 0,
    secondary: secondaryKey ? Number(row[secondaryKey]) || 0 : null,
  }));

  const maxVal = Math.max(
    1,
    ...items.map((i) => Math.max(Math.abs(i.value), i.secondary !== null ? Math.abs(i.secondary) : 0))
  );

  const rowHeight = 32;
  const labelWidth = 175;
  const barMaxWidth = 300;
  const height = items.length * rowHeight + 24;
  const width = labelWidth + barMaxWidth + 90;

  return (
    <div className="dbms-chart-wrap">
      <svg
        className="dbms-chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={title}
      >
        <title>{title}</title>
        {items.map((item, idx) => {
          const y = 12 + idx * rowHeight;
          const barW = Math.max(4, Math.round((Math.abs(item.value) / maxVal) * barMaxWidth));
          const displayLabel = item.label.length > 22 ? `${item.label.slice(0, 21)}…` : item.label;
          return (
            <g key={`${item.label}-${idx}`} transform={`translate(0, ${y})`}>
              <text
                x={labelWidth - 8}
                y={18}
                textAnchor="end"
                fontSize="12"
                fill="var(--atlas-text)"
              >
                {displayLabel}
              </text>
              <rect
                x={labelWidth}
                y={4}
                width={barW}
                height={18}
                rx="4"
                fill={item.value < 0 ? 'var(--atlas-warning-text)' : 'var(--atlas-primary)'}
              />
              <text
                x={labelWidth + barW + 8}
                y={18}
                fontSize="12"
                fontWeight="600"
                fill="var(--atlas-text)"
              >
                {item.value}
                {item.secondary !== null ? ` / ${item.secondary}` : ''}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
