import { apiFetch } from './api.js';
import { confirmDelete, el, showToast } from './app.js';

export async function renderLookups(container) {
    const data = await apiFetch('/api/lookups/all');

    container.replaceChildren(el('div', { className: 'grid-cards' },
        lookupCard('Departments', 'departments', data.departments, 'departmentId', '/api/lookups/departments', 'students', container),
        lookupCard('Skill Categories', 'categories', data.categories, 'categoryId', '/api/lookups/categories', 'skill posts', container),
        lookupCard('Skills', 'skills', data.skills, 'skillId', '/api/lookups/skills', 'skill posts or team posts', container)
    ));
}

function lookupCard(title, singularHint, items, idKey, endpoint, referencedBy, container) {
    const input = el('input', { className: 'input-control', placeholder: `New ${title.slice(0, -1)}...` });
    const addBtn = el('button', {
        type: 'button',
        className: 'btn btn-primary',
        onClick: async () => {
            if (input.value.trim().length < 2) {
                return showToast('Name must be at least 2 characters.', 'error');
            }
            try {
                await apiFetch(endpoint, { method: 'POST', body: JSON.stringify({ name: input.value.trim() }) });
                showToast('Added');
                await renderLookups(container);
            } catch (err) {
                showToast(err.message, 'error');
            }
        }
    }, 'Add');

    const rows = items.map(item => el('div', {
        style: 'display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--atlas-border);'
    },
        el('span', {}, item.name),
        el('button', {
            type: 'button',
            className: 'btn btn-danger',
            onClick: () => confirmDelete({
                title: `Delete ${item.name}`,
                message: `Delete "${item.name}"? This is blocked by the database if any ${referencedBy} currently reference it (ON DELETE RESTRICT).`,
                onConfirm: async () => {
                    try {
                        await apiFetch(`${endpoint}/${item[idKey]}`, { method: 'DELETE' });
                        showToast('Deleted');
                        await renderLookups(container);
                    } catch (err) {
                        showToast(err.message, 'error');
                    }
                }
            })
        }, 'Delete')
    ));

    return el('div', { className: 'card' },
        el('h2', { className: 'card-title' }, title),
        el('div', { className: 'toolbar' }, input, addBtn),
        el('div', {}, ...rows)
    );
}
