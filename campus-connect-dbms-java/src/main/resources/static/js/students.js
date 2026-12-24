import { apiFetch } from './api.js';
import { confirmDelete, el, emptyState, initials, loadActingAsStudents, openDialog, showToast } from './app.js';

let query = '';
let page = 1;

export async function renderStudents(container) {
    const [pageData, departments] = await Promise.all([
        apiFetch(`/api/students?q=${encodeURIComponent(query)}&page=${page}&size=10`),
        apiFetch('/api/lookups/departments')
    ]);

    const toolbar = el('div', { className: 'toolbar' },
        el('input', {
            className: 'input-control',
            placeholder: 'Search name, email, or department...',
            value: query,
            onInput: (e) => { query = e.target.value; }
        }),
        el('button', { type: 'button', className: 'btn', onClick: () => { page = 1; renderStudents(container); } }, 'Search'),
        el('button', {
            type: 'button',
            className: 'btn btn-primary',
            style: 'margin-left:auto;',
            onClick: () => openStudentModal(null, departments, () => renderStudents(container))
        }, '+ Add Student')
    );

    const body = pageData.items.length === 0
        ? emptyState('No people found', 'Try a different search or add a fictional student.')
        : el('div', { className: 'table-wrap' },
            el('table', {},
                el('thead', {}, el('tr', {},
                    el('th', {}, 'Student'),
                    el('th', {}, 'Department'),
                    el('th', {}, 'Year'),
                    el('th', {}, 'Headline'),
                    el('th', {}, 'Actions')
                )),
                el('tbody', {}, ...pageData.items.map(s => el('tr', {},
                    el('td', {}, el('div', { style: 'display:flex;align-items:center;gap:8px;' },
                        el('div', { className: 'avatar' }, initials(s.fullName)),
                        el('div', {}, el('div', { style: 'font-weight:600;' }, s.fullName), el('div', { className: 'meta-text' }, s.email))
                    )),
                    el('td', {}, s.departmentName || String(s.departmentId)),
                    el('td', {}, el('span', { className: 'badge badge-teal' }, s.yearOfStudy)),
                    el('td', {}, s.headline || '—'),
                    el('td', {}, el('div', { className: 'toolbar', style: 'margin:0;' },
                        el('button', {
                            type: 'button',
                            className: 'btn',
                            onClick: () => openStudentModal(s, departments, () => renderStudents(container))
                        }, 'Edit'),
                        el('button', {
                            type: 'button',
                            className: 'btn btn-danger',
                            onClick: () => confirmDelete({
                                title: 'Delete Student',
                                message: `Delete ${s.fullName}? This will also permanently remove all their Skill Posts, Skill Requests, Sessions, and Team Posts/Memberships.`,
                                onConfirm: async () => {
                                    await apiFetch(`/api/students/${s.studentId}`, { method: 'DELETE' });
                                    showToast('Student deleted');
                                    await loadActingAsStudents();
                                    await renderStudents(container);
                                }
                            })
                        }, 'Delete')
                    ))
                )))
            )
        );

    const pager = el('div', { className: 'toolbar', style: 'margin-top:12px;' },
        el('button', { type: 'button', className: 'btn', disabled: page <= 1 ? 'true' : null, onClick: () => { page--; renderStudents(container); } }, 'Prev'),
        el('span', { className: 'meta-text' }, `Page ${pageData.page} of ${Math.max(1, pageData.totalPages)} (${pageData.totalItems} total)`),
        el('button', { type: 'button', className: 'btn', disabled: !pageData.next ? 'true' : null, onClick: () => { page++; renderStudents(container); } }, 'Next')
    );

    container.replaceChildren(el('div', { className: 'card' }, toolbar, body, pager));
}

function openStudentModal(existing, departments, onSaved) {
    const nameIn = el('input', { className: 'input-control', value: existing?.fullName || '', placeholder: 'Full name (min 2 chars)' });
    const emailIn = el('input', { className: 'input-control', value: existing?.email || '', placeholder: 'name@example.invalid' });
    const deptSel = el('select', {}, ...departments.map(d =>
        el('option', { value: d.departmentId, selected: existing?.departmentId === d.departmentId ? 'true' : null }, d.name)
    ));
    const years = [['FIRST', '1st'], ['SECOND', '2nd'], ['THIRD', '3rd'], ['FOURTH', '4th'], ['POSTGRADUATE', 'Postgraduate']];
    const yearSel = el('select', {}, ...years.map(([enumVal, label]) =>
        el('option', { value: label, selected: (existing?.yearOfStudy === enumVal || existing?.yearOfStudy === label) ? 'true' : null }, label)
    ));
    const headIn = el('input', { className: 'input-control', value: existing?.headline || '', placeholder: 'Short headline' });
    const errText = el('div', { className: 'field-error' });

    const body = el('div', {},
        el('div', { className: 'form-grid' },
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Full Name'), nameIn),
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Email (@example.invalid)'), emailIn),
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Department'), deptSel),
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Year'), yearSel),
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Headline'), headIn)
        ),
        errText
    );

    openDialog({
        title: existing ? 'Edit Student' : 'Add Student',
        bodyNode: body,
        confirmText: existing ? 'Save Changes' : 'Create Student',
        onConfirm: async () => {
            if (nameIn.value.trim().length < 2) { errText.textContent = 'Full name must be at least 2 characters.'; return false; }
            if (!emailIn.value.includes('@')) { errText.textContent = 'Enter a valid fictional email (e.g. name@example.invalid).'; return false; }
            try {
                const payload = {
                    departmentId: Number(deptSel.value),
                    fullName: nameIn.value.trim(),
                    email: emailIn.value.trim(),
                    yearOfStudy: yearSel.value,
                    headline: headIn.value.trim()
                };
                if (existing) {
                    await apiFetch(`/api/students/${existing.studentId}`, { method: 'PUT', body: JSON.stringify(payload) });
                    showToast('Student updated');
                } else {
                    await apiFetch('/api/students', { method: 'POST', body: JSON.stringify(payload) });
                    showToast('Student created');
                }
                await loadActingAsStudents();
                await onSaved();
            } catch (err) {
                errText.textContent = err.message;
                return false;
            }
        }
    });
}
