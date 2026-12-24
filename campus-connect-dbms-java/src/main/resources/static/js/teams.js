import { apiFetch } from './api.js';
import { confirmDelete, el, emptyState, openDialog, showToast, state } from './app.js';

let query = '';
let page = 1;

export async function renderTeams(container) {
    const actingId = state.actingAsId || 0;
    const [pageData, skills] = await Promise.all([
        apiFetch(`/api/teams?q=${encodeURIComponent(query)}&page=${page}&size=8&actingAsId=${actingId}`),
        apiFetch('/api/lookups/skills')
    ]);

    const toolbar = el('div', { className: 'toolbar' },
        el('input', {
            className: 'input-control',
            placeholder: 'Search team title or event...',
            value: query,
            onInput: (e) => { query = e.target.value; }
        }),
        el('button', { type: 'button', className: 'btn', onClick: () => { page = 1; renderTeams(container); } }, 'Search'),
        el('button', {
            type: 'button',
            className: 'btn btn-primary',
            style: 'margin-left:auto;',
            onClick: () => openTeamModal(null, skills, () => renderTeams(container))
        }, '+ Create Team')
    );

    const content = pageData.items.length === 0
        ? emptyState('No team posts found', 'Create a team post to recruit teammates for an event.')
        : el('div', { className: 'grid-cards' }, ...pageData.items.map(t => renderTeamCard(t, skills, container)));

    const pager = el('div', { className: 'toolbar', style: 'margin-top:16px;' },
        el('button', { type: 'button', className: 'btn', disabled: page <= 1 ? 'true' : null, onClick: () => { page--; renderTeams(container); } }, 'Prev'),
        el('span', { className: 'meta-text' }, `Page ${pageData.page} of ${Math.max(1, pageData.totalPages)} (${pageData.totalItems} total)`),
        el('button', { type: 'button', className: 'btn', disabled: !pageData.next ? 'true' : null, onClick: () => { page++; renderTeams(container); } }, 'Next')
    );

    container.replaceChildren(toolbar, content, pager);
}

function renderTeamCard(t, skills, container) {
    const membersBox = el('div', { style: 'margin-top:10px;' });
    const statusBadge = t.full
        ? el('span', { className: 'badge badge-full' }, 'FULL')
        : el('span', { className: `badge ${t.status === 'OPEN' ? 'badge-open' : 'badge-closed'}` }, t.status);

    const actions = el('div', { className: 'toolbar', style: 'margin:0;' });

    if (t.canApply) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn btn-primary',
            onClick: async () => {
                try {
                    await apiFetch(`/api/teams/${t.id}/apply`, {
                        method: 'POST',
                        body: JSON.stringify({ studentId: state.actingAsId })
                    });
                    showToast('Applied to team');
                    await renderTeams(container);
                } catch (err) {
                    showToast(err.message, 'error');
                }
            }
        }, 'Apply'));
    }

    if (t.canWithdraw) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn',
            onClick: async () => {
                try {
                    await apiFetch(`/api/teams/${t.id}/members/${state.actingAsId}?actingAsId=${state.actingAsId}`, { method: 'DELETE' });
                    showToast('Application withdrawn');
                    await renderTeams(container);
                } catch (err) {
                    showToast(err.message, 'error');
                }
            }
        }, 'Withdraw'));
    } else if (t.myApplicationStatus && t.myApplicationStatus !== 'PENDING') {
        actions.appendChild(el('span', { className: `badge badge-${t.myApplicationStatus.toLowerCase()}` }, t.myApplicationStatus));
    }

    actions.appendChild(el('button', {
        type: 'button',
        className: 'btn',
        onClick: () => loadMembers(t.id, membersBox, container)
    }, 'Roster'));

    if (t.canEdit) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn',
            onClick: () => openTeamModal(t, skills, () => renderTeams(container))
        }, 'Edit'));
    }

    if (t.canClose) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn',
            onClick: async () => {
                await apiFetch(`/api/teams/${t.id}/status`, {
                    method: 'PATCH',
                    body: JSON.stringify({ actingAsId: state.actingAsId, status: 'closed' })
                });
                showToast('Team closed');
                await renderTeams(container);
            }
        }, 'Close'));
    }

    if (t.canReopen) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn',
            onClick: async () => {
                await apiFetch(`/api/teams/${t.id}/status`, {
                    method: 'PATCH',
                    body: JSON.stringify({ actingAsId: state.actingAsId, status: 'open' })
                });
                showToast('Team reopened');
                await renderTeams(container);
            }
        }, 'Reopen'));
    }

    if (t.canDelete) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn btn-danger',
            onClick: () => confirmDelete({
                title: 'Delete Team Post',
                message: `Delete "${t.title}"? This will also remove its required skill tags and all team applications/memberships.`,
                onConfirm: async () => {
                    await apiFetch(`/api/teams/${t.id}?actingAsId=${state.actingAsId}`, { method: 'DELETE' });
                    showToast('Team post deleted');
                    await renderTeams(container);
                }
            })
        }, 'Delete'));
    }

    const skillChips = [...(t.requiredSkillNames || [])].map(name => el('span', { className: 'badge badge-teal' }, name));

    return el('div', { className: 'card' },
        el('div', { style: 'display:flex;justify-content:space-between;gap:8px;margin-bottom:8px;' },
            statusBadge,
            el('span', { className: 'meta-text' }, `${t.occupiedSeats}/${t.teamSize} seats (incl. host)`)
        ),
        el('h3', { className: 'card-title' }, t.title),
        el('div', { className: 'meta-text' }, `${t.eventName} · Event: ${t.eventDate} · Apply by: ${t.applyBy}`),
        el('p', {}, t.description),
        el('div', { className: 'meta-text', style: 'margin-bottom:8px;' }, `Host: ${t.hostName}${t.eventLocation ? ' · ' + t.eventLocation : ''}`),
        el('div', { className: 'chips-wrap', style: 'margin-bottom:12px;' }, ...skillChips),
        actions,
        membersBox
    );
}

async function loadMembers(teamId, box, container) {
    const members = await apiFetch(`/api/teams/${teamId}/members?actingAsId=${state.actingAsId || 0}`);
    box.replaceChildren();
    if (members.length === 0) {
        box.appendChild(el('p', { className: 'meta-text' }, 'No applicants yet.'));
        return;
    }
    for (const m of members) {
        const rowActions = el('div', { style: 'display:flex;gap:6px;' });
        if (m.canAdmit) {
            rowActions.appendChild(el('button', {
                type: 'button',
                className: 'btn btn-primary',
                onClick: async () => {
                    try {
                        await apiFetch(`/api/teams/${teamId}/members/${m.studentId}/admit`, {
                            method: 'POST',
                            body: JSON.stringify({ actingAsId: state.actingAsId })
                        });
                        showToast('Member admitted');
                        await renderTeams(container);
                    } catch (err) {
                        showToast(err.message, 'error');
                    }
                }
            }, 'Admit'));
        }
        if (m.canDecline) {
            rowActions.appendChild(el('button', {
                type: 'button',
                className: 'btn',
                onClick: async () => {
                    await apiFetch(`/api/teams/${teamId}/members/${m.studentId}/decline`, {
                        method: 'POST',
                        body: JSON.stringify({ actingAsId: state.actingAsId })
                    });
                    showToast('Applicant declined');
                    await loadMembers(teamId, box, container);
                }
            }, 'Decline'));
        }
        if (m.canWithdraw) {
            rowActions.appendChild(el('button', {
                type: 'button',
                className: 'btn',
                onClick: async () => {
                    await apiFetch(`/api/teams/${teamId}/members/${m.studentId}?actingAsId=${state.actingAsId}`, { method: 'DELETE' });
                    showToast('Application withdrawn');
                    await renderTeams(container);
                }
            }, 'Withdraw'));
        }

        box.appendChild(el('div', {
            style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--atlas-border);'
        },
            el('span', {}, `${m.studentName} `, el('span', { className: `badge badge-${m.status.toLowerCase()}` }, m.status)),
            rowActions
        ));
    }
}

function openTeamModal(existing, skills, onSaved) {
    if (!state.actingAsId) return showToast('Select an Acting-as student first', 'error');

    const titleIn = el('input', { className: 'input-control', value: existing?.title || '', placeholder: 'Team title (min 3 chars)' });
    const eventIn = el('input', { className: 'input-control', value: existing?.eventName || '', placeholder: 'Event name (min 2 chars)' });
    const eventDateIn = el('input', { className: 'input-control', type: 'date', value: existing?.eventDate || '' });
    const applyByIn = el('input', { className: 'input-control', type: 'date', value: existing?.applyBy || '' });
    const locIn = el('input', { className: 'input-control', value: existing?.eventLocation || '', placeholder: 'Location' });
    const sizeIn = el('input', { className: 'input-control', type: 'number', min: '2', max: '10', value: String(existing?.teamSize || 4) });
    const descIn = el('textarea', { placeholder: 'Describe roles needed (min 10 chars)...' }, existing?.description || '');
    const errText = el('div', { className: 'field-error' });

    const selected = new Set(existing?.requiredSkillIds || []);
    const chipsWrap = el('div', { className: 'chips-wrap' }, ...skills.map(sk => {
        const chip = el('button', {
            type: 'button',
            className: `chip-toggle ${selected.has(sk.skillId) ? 'selected' : ''}`
        }, sk.name);
        chip.addEventListener('click', () => {
            if (selected.has(sk.skillId)) {
                selected.delete(sk.skillId);
                chip.classList.remove('selected');
            } else {
                selected.add(sk.skillId);
                chip.classList.add('selected');
            }
        });
        return chip;
    }));

    const body = el('div', {},
        el('div', { className: 'form-grid' },
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Title'), titleIn),
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Event Name'), eventIn),
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Event Date'), eventDateIn),
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Apply By'), applyByIn),
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Location'), locIn),
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Team Size (2–10, incl. host)'), sizeIn)
        ),
        el('div', { className: 'form-field', style: 'margin-bottom:10px;' }, el('label', { className: 'label-default' }, 'Description'), descIn),
        el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Required Skills'), chipsWrap),
        errText
    );

    openDialog({
        title: existing ? 'Edit Team Post' : 'Create Team Post',
        bodyNode: body,
        confirmText: existing ? 'Save Changes' : 'Create Team',
        onConfirm: async () => {
            if (titleIn.value.trim().length < 3) { errText.textContent = 'Title must be at least 3 characters.'; return false; }
            if (eventIn.value.trim().length < 2) { errText.textContent = 'Event name must be at least 2 characters.'; return false; }
            if (!eventDateIn.value || !applyByIn.value) { errText.textContent = 'Event date and Apply-by date are required.'; return false; }
            if (applyByIn.value > eventDateIn.value) { errText.textContent = 'Apply-by date cannot be after Event date.'; return false; }
            if (descIn.value.trim().length < 10) { errText.textContent = 'Description must be at least 10 characters.'; return false; }
            try {
                const payload = {
                    hostId: existing ? existing.hostId : state.actingAsId,
                    title: titleIn.value.trim(),
                    eventName: eventIn.value.trim(),
                    eventDate: eventDateIn.value,
                    applyBy: applyByIn.value,
                    eventLocation: locIn.value.trim(),
                    description: descIn.value.trim(),
                    teamSize: Number(sizeIn.value),
                    status: existing ? existing.status.toLowerCase() : 'open',
                    requiredSkillIds: [...selected]
                };
                if (existing) {
                    await apiFetch(`/api/teams/${existing.id}?actingAsId=${state.actingAsId}`, {
                        method: 'PUT',
                        body: JSON.stringify(payload)
                    });
                    showToast('Team post updated');
                } else {
                    await apiFetch('/api/teams', { method: 'POST', body: JSON.stringify(payload) });
                    showToast('Team post created');
                }
                await onSaved();
            } catch (err) {
                errText.textContent = err.message;
                return false;
            }
        }
    });
}
