import { apiFetch } from './api.js';
import { el, getActingAsStudent, initials, navigate } from './app.js';

export async function renderDashboard(container) {
    const data = await apiFetch('/api/dashboard');
    const stats = data.stats;
    const current = getActingAsStudent();

    const actingCard = el('div', { className: 'card', style: 'margin-bottom:20px;' },
        el('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;' },
            el('div', { style: 'display:flex;align-items:center;gap:12px;' },
                el('div', { className: 'avatar' }, initials(current?.fullName)),
                el('div', {},
                    el('div', { className: 'card-title', style: 'margin:0;' },
                        current ? `Welcome, ${current.fullName}` : 'No student selected'),
                    el('div', { className: 'meta-text' },
                        current ? `${current.departmentName || ''} · ${current.yearOfStudy} · ${current.email}` : 'Add a student in People to get started.')
                )
            ),
            el('div', { className: 'toolbar', style: 'margin:0;' },
                el('button', { type: 'button', className: 'btn btn-primary', onClick: () => navigate('skill-posts') }, 'Browse Skill Share'),
                el('button', { type: 'button', className: 'btn', onClick: () => navigate('teams') }, 'Find Teammate'),
                el('button', { type: 'button', className: 'btn', onClick: () => navigate('insights') }, 'View Insights')
            )
        )
    );

    const countsGrid = el('div', { className: 'grid-cards' },
        statCard('People', stats.studentCount, 'Registered students', 'students'),
        statCard('Skill Share', stats.skillPostCount, 'Teach & learn posts', 'skill-posts'),
        statCard('Requests', stats.requestCount, 'Peer skill requests', 'skill-requests'),
        statCard('Sessions', stats.sessionCount, 'Scheduled & completed', 'sessions'),
        statCard('Find Teammate', stats.teamPostCount, 'Event recruitment teams', 'teams')
    );

    container.replaceChildren(actingCard, countsGrid);
}

function statCard(label, value, hint, targetPage) {
    return el('div', { className: 'card' },
        el('div', { className: 'meta-text' }, label),
        el('div', { className: 'stat-value' }, String(value)),
        el('div', { className: 'meta-text', style: 'margin-bottom:10px;' }, hint),
        el('button', { type: 'button', className: 'btn', onClick: () => navigate(targetPage) }, `Open ${label}`)
    );
}
