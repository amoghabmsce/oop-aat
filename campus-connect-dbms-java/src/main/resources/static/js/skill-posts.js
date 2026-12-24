import { apiFetch } from './api.js';
import { confirmDelete, el, emptyState, openDialog, showToast, state } from './app.js';

let query = '';
let page = 1;
let tab = 'explore'; // 'explore' | 'mine'
let typeFilter = 'all'; // 'all' | 'TEACH' | 'LEARN'

export async function renderSkillPosts(container) {
    const actingId = state.actingAsId || 0;
    const [pageData, lookups] = await Promise.all([
        apiFetch(`/api/skill-posts?q=${encodeURIComponent(query)}&page=${page}&size=10&actingAsId=${actingId}`),
        apiFetch('/api/lookups/all')
    ]);

    const filteredItems = pageData.items.filter(p => {
        if (tab === 'mine' && p.authorId !== actingId) return false;
        if (typeFilter !== 'all' && p.postType !== typeFilter) return false;
        return true;
    });

    const tabs = el('div', { className: 'tabs-row' },
        el('button', { type: 'button', className: `tab-btn ${tab === 'explore' ? 'active' : ''}`, onClick: () => { tab = 'explore'; renderSkillPosts(container); } }, 'Explore'),
        el('button', { type: 'button', className: `tab-btn ${tab === 'mine' ? 'active' : ''}`, onClick: () => { tab = 'mine'; renderSkillPosts(container); } }, 'My Posts')
    );

    const toolbar = el('div', { className: 'toolbar' },
        el('input', {
            className: 'input-control',
            placeholder: 'Search title, description, or category...',
            value: query,
            onInput: (e) => { query = e.target.value; }
        }),
        el('select', {
            onChange: (e) => { typeFilter = e.target.value; renderSkillPosts(container); }
        },
            el('option', { value: 'all', selected: typeFilter === 'all' ? 'true' : null }, 'All types'),
            el('option', { value: 'TEACH', selected: typeFilter === 'TEACH' ? 'true' : null }, 'Teach'),
            el('option', { value: 'LEARN', selected: typeFilter === 'LEARN' ? 'true' : null }, 'Learn')
        ),
        el('button', { type: 'button', className: 'btn', onClick: () => { page = 1; renderSkillPosts(container); } }, 'Search'),
        el('button', {
            type: 'button',
            className: 'btn btn-primary',
            style: 'margin-left:auto;',
            onClick: () => openPostModal(null, lookups, () => renderSkillPosts(container))
        }, '+ Share a Skill')
    );

    const content = filteredItems.length === 0
        ? emptyState('No skill posts match', 'Try clearing your search/filters or share a new skill.')
        : el('div', { className: 'grid-cards' }, ...filteredItems.map(post => renderPostCard(post, lookups, container)));

    const pager = el('div', { className: 'toolbar', style: 'margin-top:16px;' },
        el('button', { type: 'button', className: 'btn', disabled: page <= 1 ? 'true' : null, onClick: () => { page--; renderSkillPosts(container); } }, 'Prev'),
        el('span', { className: 'meta-text' }, `Page ${pageData.page} of ${Math.max(1, pageData.totalPages)} (${pageData.totalItems} total)`),
        el('button', { type: 'button', className: 'btn', disabled: !pageData.next ? 'true' : null, onClick: () => { page++; renderSkillPosts(container); } }, 'Next')
    );

    container.replaceChildren(tabs, toolbar, content, pager);
}

function renderPostCard(post, lookups, container) {
    const badges = [...(post.skillNames || [])].map(name => el('span', { className: 'badge badge-teal' }, name));
    const actions = el('div', { className: 'toolbar', style: 'margin:0;' });

    if (post.canRequest) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn btn-primary',
            onClick: () => openRequestModal(post, () => renderSkillPosts(container))
        }, 'Send Request'));
    } else if (post.alreadyRequested) {
        actions.appendChild(el('span', { className: 'badge badge-pending' }, 'Requested'));
    }

    if (post.canEdit) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn',
            onClick: () => openPostModal(post, lookups, () => renderSkillPosts(container))
        }, 'Edit'));
    }

    if (post.canClose) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn',
            onClick: async () => {
                await apiFetch(`/api/skill-posts/${post.id}/status`, {
                    method: 'PATCH',
                    body: JSON.stringify({ actingAsId: state.actingAsId, status: 'closed' })
                });
                showToast('Post closed');
                await renderSkillPosts(container);
            }
        }, 'Close'));
    }

    if (post.canReopen) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn',
            onClick: async () => {
                await apiFetch(`/api/skill-posts/${post.id}/status`, {
                    method: 'PATCH',
                    body: JSON.stringify({ actingAsId: state.actingAsId, status: 'open' })
                });
                showToast('Post reopened');
                await renderSkillPosts(container);
            }
        }, 'Reopen'));
    }

    if (post.canDelete) {
        actions.appendChild(el('button', {
            type: 'button',
            className: 'btn btn-danger',
            onClick: () => confirmDelete({
                title: 'Delete Skill Post',
                message: `Delete "${post.title}"? This will also remove its skill tags, all associated Skill Requests, and any scheduled Sessions.`,
                onConfirm: async () => {
                    await apiFetch(`/api/skill-posts/${post.id}?actingAsId=${state.actingAsId}`, { method: 'DELETE' });
                    showToast('Skill post deleted');
                    await renderSkillPosts(container);
                }
            })
        }, 'Delete'));
    }

    return el('div', { className: 'card' },
        el('div', { style: 'display:flex;justify-content:space-between;gap:8px;margin-bottom:8px;' },
            el('span', { className: `badge ${post.status === 'OPEN' ? 'badge-open' : 'badge-closed'}` }, `${post.postType} · ${post.status}`),
            el('span', { className: 'meta-text' }, post.categoryName || '')
        ),
        el('h3', { className: 'card-title' }, post.title),
        el('p', {}, post.description),
        el('div', { className: 'meta-text', style: 'margin-bottom:8px;' }, `By ${post.authorName} · ${post.availability || 'Flexible'}`),
        el('div', { className: 'chips-wrap', style: 'margin-bottom:12px;' }, ...badges),
        actions
    );
}

function openRequestModal(post, onSaved) {
    const msgIn = el('textarea', { placeholder: 'Optional note for the post author (max 500 chars)...' });
    const node = el('div', {},
        el('p', { className: 'meta-text' }, `Sending request to ${post.authorName} for "${post.title}".`),
        el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Message'), msgIn)
    );
    openDialog({
        title: 'Send Skill Request',
        bodyNode: node,
        confirmText: 'Send Request',
        onConfirm: async () => {
            try {
                await apiFetch('/api/skill-requests', {
                    method: 'POST',
                    body: JSON.stringify({
                        postId: post.id,
                        fromStudentId: state.actingAsId,
                        message: msgIn.value
                    })
                });
                showToast('Skill request sent');
                await onSaved();
            } catch (err) {
                showToast(err.message, 'error');
                return false;
            }
        }
    });
}

function openPostModal(existing, lookups, onSaved) {
    if (!state.actingAsId) return showToast('Select an Acting-as student first', 'error');

    const titleIn = el('input', { className: 'input-control', value: existing?.title || '', placeholder: 'Title (min 3 chars)' });
    const catSel = el('select', {}, ...lookups.categories.map(c =>
        el('option', { value: c.categoryId, selected: existing?.categoryId === c.categoryId ? 'true' : null }, c.name)
    ));
    const typeSel = el('select', {},
        el('option', { value: 'teach', selected: existing?.postType === 'TEACH' ? 'true' : null }, 'Teach'),
        el('option', { value: 'learn', selected: existing?.postType === 'LEARN' ? 'true' : null }, 'Learn')
    );
    const availIn = el('input', { className: 'input-control', value: existing?.availability || '', placeholder: 'e.g. Weekdays 5-7 PM' });
    const descIn = el('textarea', { placeholder: 'Describe what you offer or want to learn (min 10 chars)...' }, existing?.description || '');
    const errText = el('div', { className: 'field-error' });

    const selected = new Set(existing?.skillIds || []);
    const chipsWrap = el('div', { className: 'chips-wrap' }, ...lookups.skills.map(sk => {
        const chip = el('button', {
            type: 'button',
            className: `chip-toggle ${selected.has(sk.skillId) ? 'selected' : ''}`
        }, sk.name);
        chip.addEventListener('click', () => {
            if (selected.has(sk.skillId)) {
                selected.delete(sk.skillId);
                chip.classList.remove('selected');
            } else if (selected.size < 5) {
                selected.add(sk.skillId);
                chip.classList.add('selected');
            } else {
                showToast('You can select at most 5 skills.', 'error');
            }
        });
        return chip;
    }));

    const body = el('div', {},
        el('div', { className: 'form-grid' },
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Title'), titleIn),
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Category'), catSel),
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Type'), typeSel),
            el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Availability'), availIn)
        ),
        el('div', { className: 'form-field', style: 'margin-bottom:10px;' }, el('label', { className: 'label-default' }, 'Description'), descIn),
        el('div', { className: 'form-field' }, el('label', { className: 'label-default' }, 'Skills (up to 5)'), chipsWrap),
        errText
    );

    openDialog({
        title: existing ? 'Edit Skill Post' : 'Share a Skill',
        bodyNode: body,
        confirmText: existing ? 'Save Changes' : 'Publish Post',
        onConfirm: async () => {
            if (titleIn.value.trim().length < 3) {
                errText.textContent = 'Title must be at least 3 characters.';
                return false;
            }
            if (descIn.value.trim().length < 10) {
                errText.textContent = 'Description must be at least 10 characters.';
                return false;
            }
            try {
                const payload = {
                    authorId: existing ? existing.authorId : state.actingAsId,
                    categoryId: Number(catSel.value),
                    postType: typeSel.value,
                    title: titleIn.value.trim(),
                    description: descIn.value.trim(),
                    availability: availIn.value.trim(),
                    status: existing ? existing.status.toLowerCase() : 'open',
                    skillIds: [...selected]
                };
                if (existing) {
                    await apiFetch(`/api/skill-posts/${existing.id}?actingAsId=${state.actingAsId}`, {
                        method: 'PUT',
                        body: JSON.stringify(payload)
                    });
                    showToast('Skill post updated');
                } else {
                    await apiFetch('/api/skill-posts', { method: 'POST', body: JSON.stringify(payload) });
                    showToast('Skill post published');
                }
                await onSaved();
            } catch (err) {
                errText.textContent = err.message;
                return false;
            }
        }
    });
}
