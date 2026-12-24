import { apiFetch } from './api.js';
import { renderDashboard } from './dashboard.js';
import { renderStudents } from './students.js';
import { renderSkillPosts } from './skill-posts.js';
import { renderSkillRequests } from './skill-requests.js';
import { renderSessions } from './sessions.js';
import { renderTeams } from './teams.js';
import { renderLookups } from './lookups.js';
import { renderInsights } from './insights.js';

const STORAGE_KEY = 'campus_connect_acting_as_id';

export const state = {
    actingAsId: null,
    students: [],
    currentPage: 'dashboard'
};

const PAGE_TITLES = {
    'dashboard': 'Dashboard',
    'skill-posts': 'Skill Share',
    'teams': 'Find Teammate',
    'skill-requests': 'Requests',
    'sessions': 'Sessions',
    'students': 'People',
    'lookups': 'Lookups',
    'insights': 'Insights'
};

const RENDERERS = {
    'dashboard': renderDashboard,
    'skill-posts': renderSkillPosts,
    'teams': renderTeams,
    'skill-requests': renderSkillRequests,
    'sessions': renderSessions,
    'students': renderStudents,
    'lookups': renderLookups,
    'insights': renderInsights
};

export function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (k === 'className') node.className = v;
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
        else if (v !== null && v !== undefined) node.setAttribute(k, v);
    }
    for (const child of children) {
        if (child === null || child === undefined) continue;
        node.appendChild(typeof child === 'string' || typeof child === 'number'
            ? document.createTextNode(String(child))
            : child);
    }
    return node;
}

export function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type}`;
    setTimeout(() => toast.classList.add('hidden'), 4500);
}

export function initials(name) {
    if (!name) return '?';
    return name.split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase() || '').join('') || '?';
}

export function getActingAsStudent() {
    return state.students.find(s => s.studentId === state.actingAsId) || null;
}

function readStoredActingAs() {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const parsed = Number(raw);
        return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
    } catch {
        return null;
    }
}

function writeStoredActingAs(id) {
    try {
        if (id) window.localStorage.setItem(STORAGE_KEY, String(id));
        else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
        // Ignore storage restrictions
    }
}

export function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
}

export function openDialog({ title, bodyNode, confirmText = 'Confirm', danger = false, onConfirm }) {
    const backdrop = document.getElementById('modal-backdrop');
    document.getElementById('modal-title').textContent = title;
    const body = document.getElementById('modal-body');
    const footer = document.getElementById('modal-footer');
    body.replaceChildren(bodyNode);

    const cancelBtn = el('button', { type: 'button', className: 'btn', onClick: closeModal }, 'Cancel');
    const confirmBtn = el('button', {
        type: 'button',
        className: `btn ${danger ? 'btn-danger' : 'btn-primary'}`,
        onClick: async () => {
            confirmBtn.disabled = true;
            try {
                const ok = await onConfirm();
                if (ok !== false) closeModal();
            } finally {
                confirmBtn.disabled = false;
            }
        }
    }, confirmText);

    footer.replaceChildren(cancelBtn, confirmBtn);
    backdrop.classList.remove('hidden');
}

export function confirmDelete({ title, message, onConfirm }) {
    openDialog({
        title,
        bodyNode: el('p', {}, message),
        confirmText: 'Delete',
        danger: true,
        onConfirm
    });
}

export function emptyState(title, copy) {
    return el('div', { className: 'empty-state' },
        el('div', { className: 'card-title' }, title),
        el('p', { className: 'meta-text' }, copy)
    );
}

export async function loadActingAsStudents() {
    try {
        const list = await apiFetch('/api/students/all');
        state.students = list;
        const select = document.getElementById('acting-as-select');
        select.replaceChildren();
        if (list.length === 0) {
            select.appendChild(el('option', { value: '' }, 'No students yet'));
            state.actingAsId = null;
            document.getElementById('acting-as-avatar').textContent = '?';
            return;
        }
        for (const s of list) {
            select.appendChild(el('option', { value: s.studentId }, `${s.fullName} (${s.departmentName || ''})`));
        }
        const preferred = state.actingAsId || readStoredActingAs();
        state.actingAsId = (preferred && list.some(s => s.studentId === preferred)) ? preferred : list[0].studentId;
        writeStoredActingAs(state.actingAsId);
        select.value = String(state.actingAsId);
        const current = getActingAsStudent();
        document.getElementById('acting-as-avatar').textContent = initials(current?.fullName);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

export async function navigate(page) {
    state.currentPage = page;
    document.getElementById('page-title').textContent = PAGE_TITLES[page] || 'Campus Connect';
    document.querySelectorAll('.nav-link').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.page === page);
    });
    toggleMobileSidebar(false);

    const container = document.getElementById('view-container');
    container.replaceChildren(el('p', { className: 'meta-text' }, 'Loading...'));
    const renderer = RENDERERS[page];
    if (renderer) {
        try {
            await renderer(container);
        } catch (err) {
            container.replaceChildren();
            showToast(err.message, 'error');
        }
    }
}

function toggleMobileSidebar(open) {
    document.getElementById('sidebar').classList.toggle('is-open', open);
    document.getElementById('sidebar-backdrop').classList.toggle('hidden', !open);
}

document.addEventListener('DOMContentLoaded', async () => {
    document.querySelectorAll('.nav-link').forEach(btn => {
        btn.addEventListener('click', () => navigate(btn.dataset.page));
    });
    document.getElementById('sidebar-open-btn').addEventListener('click', () => toggleMobileSidebar(true));
    document.getElementById('sidebar-close-btn').addEventListener('click', () => toggleMobileSidebar(false));
    document.getElementById('sidebar-backdrop').addEventListener('click', () => toggleMobileSidebar(false));
    document.getElementById('modal-close-btn').addEventListener('click', closeModal);

    document.getElementById('acting-as-select').addEventListener('change', async (e) => {
        state.actingAsId = Number(e.target.value) || null;
        writeStoredActingAs(state.actingAsId);
        const current = getActingAsStudent();
        document.getElementById('acting-as-avatar').textContent = initials(current?.fullName);
        await navigate(state.currentPage);
    });

    await loadActingAsStudents();
    await navigate('dashboard');
});
