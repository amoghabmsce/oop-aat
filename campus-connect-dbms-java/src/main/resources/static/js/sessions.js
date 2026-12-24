import { apiFetch } from './api.js';
import { confirmDelete, el, emptyState, showToast, state } from './app.js';

export async function renderSessions(container) {
    const actingId = state.actingAsId || 0;
    const list = await apiFetch(`/api/sessions?actingAsId=${actingId}`);

    if (list.length === 0) {
        container.replaceChildren(emptyState('No sessions yet', 'Confirm a request in Requests, then schedule a session.'));
        return;
    }

    const table = el('table', {},
        el('thead', {}, el('tr', {},
            el('th', {}, 'Post'),
            el('th', {}, 'Participants'),
            el('th', {}, 'Time'),
            el('th', {}, 'Place'),
            el('th', {}, 'Status'),
            el('th', {}, 'Actions')
        )),
        el('tbody', {}, ...list.map(s => {
            const actions = el('div', { className: 'toolbar', style: 'margin:0;' });
            if (s.canComplete) {
                actions.appendChild(el('button', {
                    type: 'button',
                    className: 'btn btn-primary',
                    onClick: async () => {
                        await apiFetch(`/api/sessions/${s.sessionId}/status`, {
                            method: 'PATCH',
                            body: JSON.stringify({ actingAsId: state.actingAsId, status: 'completed' })
                        });
                        showToast('Session marked completed');
                        await renderSessions(container);
                    }
                }, 'Complete'));
            }
            if (s.canCancel) {
                actions.appendChild(el('button', {
                    type: 'button',
                    className: 'btn',
                    onClick: async () => {
                        await apiFetch(`/api/sessions/${s.sessionId}/status`, {
                            method: 'PATCH',
                            body: JSON.stringify({ actingAsId: state.actingAsId, status: 'cancelled' })
                        });
                        showToast('Session cancelled');
                        await renderSessions(container);
                    }
                }, 'Cancel'));
            }
            if (s.canDelete) {
                actions.appendChild(el('button', {
                    type: 'button',
                    className: 'btn btn-danger',
                    onClick: () => confirmDelete({
                        title: 'Delete Session',
                        message: 'Delete this scheduled session?',
                        onConfirm: async () => {
                            await apiFetch(`/api/sessions/${s.sessionId}`, { method: 'DELETE' });
                            showToast('Session deleted');
                            await renderSessions(container);
                        }
                    })
                }, 'Delete'));
            }

            return el('tr', {},
                el('td', {}, s.postTitle || `Request #${s.requestId}`),
                el('td', {}, s.participantNames || '—'),
                el('td', {}, `${String(s.startAt).replace('T', ' ').slice(0, 16)} -> ${String(s.endAt).replace('T', ' ').slice(0, 16)}`),
                el('td', {}, s.place),
                el('td', {}, el('span', { className: `badge badge-${s.status.toLowerCase()}` }, s.status)),
                el('td', {}, actions)
            );
        }))
    );

    container.replaceChildren(el('div', { className: 'card' }, el('div', { className: 'table-wrap' }, table)));
}
