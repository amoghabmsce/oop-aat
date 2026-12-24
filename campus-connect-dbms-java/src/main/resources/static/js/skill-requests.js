import { apiFetch } from './api.js';
import { confirmDelete, el, emptyState, openDialog, showToast, state } from './app.js';

let statusFilter = '';
let tab = 'incoming'; // 'incoming' | 'outgoing' | 'all'

export async function renderSkillRequests(container) {
    const actingId = state.actingAsId || 0;
    const url = statusFilter
        ? `/api/skill-requests?status=${encodeURIComponent(statusFilter)}&actingAsId=${actingId}`
        : `/api/skill-requests?actingAsId=${actingId}`;
    const list = await apiFetch(url);

    const filtered = list.filter(r => {
        if (tab === 'incoming') return r.postAuthorId === actingId;
        if (tab === 'outgoing') return r.fromStudentId === actingId;
        return true;
    });

    const tabs = el('div', { className: 'tabs-row' },
        el('button', { type: 'button', className: `tab-btn ${tab === 'incoming' ? 'active' : ''}`, onClick: () => { tab = 'incoming'; renderSkillRequests(container); } }, 'Incoming'),
        el('button', { type: 'button', className: `tab-btn ${tab === 'outgoing' ? 'active' : ''}`, onClick: () => { tab = 'outgoing'; renderSkillRequests(container); } }, 'Outgoing'),
        el('button', { type: 'button', className: `tab-btn ${tab === 'all' ? 'active' : ''}`, onClick: () => { tab = 'all'; renderSkillRequests(container); } }, 'All')
    );

    const filterSel = el('select', {
        onChange: (e) => { statusFilter = e.target.value; renderSkillRequests(container); }
    },
        el('option', { value: '' }, 'All statuses'),
        ...['pending', 'confirmed', 'declined', 'cancelled'].map(st =>
            el('option', { value: st, selected: statusFilter === st ? 'true' : null }, st)
        )
    );

    const body = filtered.length === 0
        ? emptyState('No requests here', 'Switch tabs or send a request from Skill Share.')
        : el('div', { className: 'card' },
            el('div', { className: 'table-wrap' },
                el('table', {},
                    el('thead', {}, el('tr', {},
                        el('th', {}, 'Post'),
                        el('th', {}, 'From -> To'),
                        el('th', {}, 'Message'),
                        el('th', {}, 'Status'),
                        el('th', {}, 'Actions')
                    )),
                    el('tbody', {}, ...filtered.map(r => renderRow(r, container)))
                )
            )
        );

    container.replaceChildren(
        tabs,
        el('div', { className: 'toolbar' }, el('label', { className: 'label-default' }, 'Status:'), filterSel),
        body
    );
}

function renderRow(r, container) {
    const actions = el('div', { className: 'toolbar', style: 'margin:0;' });

    if (r.canConfirm) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn btn-primary',
            onClick: () => updateStatus(r.requestId, 'confirmed', 'Request confirmed', container)
        }, 'Confirm'));
    }
    if (r.canDecline) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn',
            onClick: () => updateStatus(r.requestId, 'declined', 'Request declined', container)
        }, 'Decline'));
    }
    if (r.canCancel) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn',
            onClick: () => updateStatus(r.requestId, 'cancelled', 'Request cancelled', container)
        }, 'Cancel'));
    }
    if (r.canSchedule) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn btn-primary',
            onClick: () => openScheduleModal(r, () => renderSkillRequests(container))
        }, 'Schedule Session'));
    } else if (r.hasSession) {
        actions.appendChild(el('span', { className: 'badge badge-teal' }, 'Session scheduled'));
    }

    if (r.canDelete) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn btn-danger',
            onClick: () => confirmDelete({
                title: 'Delete Skill Request',
                message: 'Delete this request? Any scheduled Session linked to this request will also be removed.',
                onConfirm: async () => {
                    await apiFetch(`/api/skill-requests/${r.requestId}`, { method: 'DELETE' });
                    showToast('Request deleted');
                    await renderSkillRequests(container);
                }
            })
        }, 'Delete'));
    }

    return el('tr', {},
        el('td', {}, r.postTitle || `#${r.postId}`,
            r.postStatus === 'closed' ? el('div', { className: 'meta-text' }, '(Post closed)') : null),
        el('td', {}, `${r.fromStudentName} -> ${r.postAuthorName}`),
        el('td', {}, r.message || '—'),
        el('td', {}, el('span', { className: `badge badge-${r.status.toLowerCase()}` }, r.status)),
        el('td', {}, actions)
    );
}

async function updateStatus(requestId, status, toastMsg, container) {
    try {
        await apiFetch(`/api/skill-requests/${requestId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ actingAsId: state.actingAsId, status })
        });
        showToast(toastMsg);
        await renderSkillRequests(container);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function openScheduleModal(r, onSaved) {
    const tomorrow = new Date(Date.now() + 86400000);
    const pad = n => String(n).padStart(2, '0');
    const toLocal = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

    const startIn = el('input', { className: 'input-control', type: 'datetime-local', value: toLocal(tomorrow) });
    const endIn = el('input', { className: 'input-control', type: 'datetime-local', value: toLocal(new Date(tomorrow.getTime() + 3600000)) });
    const placeIn = el('input', { className: 'input-control', placeholder: 'e.g. Campus Library Room 204' });
    const errText = el('div', { className: 'field-error' });

    const body = el('div', {},
        el('p', { className: 'meta-text' }, `Scheduling session for "${r.postTitle}" (${r.fromStudentName} & ${r.postAuthorName}).`),
        el('div', { className: 'form-field', style: 'margin-bottom:10px;' }, el('label', { className: 'label-default' }, 'Start Time'), startIn),
        el('div', { className: 'form-field', style: 'margin-bottom:10px;' }, el('label', { className: 'label-default' }, 'End Time'), endIn),
        el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Place (min 2 chars)'), placeIn),
        errText
    );

    openDialog({
        title: 'Schedule Session',
        bodyNode: body,
        confirmText: 'Schedule',
        onConfirm: async () => {
            if (!startIn.value || !endIn.value) { errText.textContent = 'Start and end times are required.'; return false; }
            if (endIn.value <= startIn.value) { errText.textContent = 'End time must be after start time.'; return false; }
            if (placeIn.value.trim().length < 2) { errText.textContent = 'Place must be at least 2 characters.'; return false; }
            try {
                await apiFetch('/api/sessions', {
                    method: 'POST',
                    body: JSON.stringify({
                        requestId: r.requestId,
                        actingAsId: state.actingAsId,
                        startAt: startIn.value.length === 16 ? `${startIn.value}:00` : startIn.value,
                        endAt: endIn.value.length === 16 ? `${endIn.value}:00` : endIn.value,
                        place: placeIn.value.trim()
                    })
                });
                showToast('Session scheduled');
                await onSaved();
            } catch (err) {
                errText.textContent = err.message;
                return false;
            }
        }
    });
}
