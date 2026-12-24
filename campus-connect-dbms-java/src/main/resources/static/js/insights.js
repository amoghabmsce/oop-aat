import { apiFetch } from './api.js';
import { el, emptyState } from './app.js';

export async function renderInsights(container) {
    const data = await apiFetch('/api/dashboard');
    const stats = data.stats;

    const topSkillEntries = (stats.topRequestedSkills || []).map(e => {
        const keys = Object.keys(e);
        return keys.length === 1 && !('key' in e) ? [keys[0], e[keys[0]]] : [e.key, e.value];
    });

    const topSkillsCard = el('div', { className: 'card' },
        el('h2', { className: 'card-title' }, '1. Top Requested Skills'),
        renderBars(topSkillEntries),
        el('p', { className: 'meta-text' }, 'Computed in Java via Stream.flatMap() + Collectors.groupingBy().')
    );

    const catEntries = Object.entries(stats.requestsPerCategory || {});
    const reqByCatCard = el('div', { className: 'card' },
        el('h2', { className: 'card-title' }, '2. Requests per Category'),
        renderBars(catEntries),
        el('p', { className: 'meta-text' }, 'Computed in Java via Collectors.groupingBy() + counting().')
    );

    const fillCard = el('div', { className: 'card' },
        el('h2', { className: 'card-title' }, '3. Average Team Fill Rate'),
        el('div', { className: 'stat-value' }, `${stats.averageTeamFillPercent}%`),
        el('div', { className: 'bar-track', style: 'margin: 8px 0 12px;' },
            el('div', { className: 'bar-fill', style: `width: ${Math.min(100, stats.averageTeamFillPercent)}%` })
        ),
        el('p', { className: 'meta-text' },
            'Computed in Java via Stream.mapToDouble() + average(), counting 1 host + admitted members vs team_size.')
    );

    container.replaceChildren(el('div', { className: 'grid-cards' }, topSkillsCard, reqByCatCard, fillCard));
}

function renderBars(entries) {
    if (!entries || entries.length === 0) {
        return emptyState('No activity yet', 'Insights appear once requests are created.');
    }
    const maxVal = Math.max(...entries.map(([, v]) => Number(v) || 0), 1);
    const wrap = el('div', { style: 'margin-bottom:10px;' });
    for (const [label, val] of entries) {
        const pct = Math.round((Number(val) / maxVal) * 100);
        wrap.appendChild(el('div', { className: 'bar-row' },
            el('span', { className: 'bar-label' }, label),
            el('div', { className: 'bar-track' }, el('div', { className: 'bar-fill', style: `width: ${pct}%` })),
            el('span', { className: 'meta-text' }, String(val))
        ));
    }
    return wrap;
}
