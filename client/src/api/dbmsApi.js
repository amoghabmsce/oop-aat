import { apiRequest } from './client.js';

function toQuery(params = {}) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      sp.set(k, String(v));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

function makeCrudApi(basePath) {
  return {
    list: (params) => apiRequest(`${basePath}${toQuery(params)}`),
    getById: (id) => apiRequest(`${basePath}/${id}`),
    create: (body) => apiRequest(basePath, { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body) =>
      apiRequest(`${basePath}/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id) => apiRequest(`${basePath}/${id}`, { method: 'DELETE' }),
  };
}

export const dbmsApi = {
  dashboard: () => apiRequest('/dashboard'),
  departments: makeCrudApi('/departments'),
  skillCategories: makeCrudApi('/skill-categories'),
  skills: makeCrudApi('/skills'),
  students: makeCrudApi('/students'),
  skillPosts: {
    ...makeCrudApi('/skill-posts'),
    replaceSkills: (id, skillIds) =>
      apiRequest(`/skill-posts/${id}/skills`, {
        method: 'PUT',
        body: JSON.stringify({ skill_ids: skillIds }),
      }),
  },
  skillRequests: {
    ...makeCrudApi('/skill-requests'),
    updateStatus: (id, status) =>
      apiRequest(`/skill-requests/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
  },
  skillSessions: makeCrudApi('/skill-sessions'),
  teamPosts: {
    ...makeCrudApi('/team-posts'),
    replaceSkills: (id, skillIds) =>
      apiRequest(`/team-posts/${id}/skills`, {
        method: 'PUT',
        body: JSON.stringify({ skill_ids: skillIds }),
      }),
  },
  teamMembers: {
    list: (params) => apiRequest(`/team-members${toQuery(params)}`),
    apply: (teamPostId, studentId) =>
      apiRequest('/team-members', {
        method: 'POST',
        body: JSON.stringify({ team_post_id: teamPostId, student_id: studentId }),
      }),
    updateStatus: (teamPostId, studentId, action) =>
      apiRequest('/team-members/status', {
        method: 'PATCH',
        body: JSON.stringify({ team_post_id: teamPostId, student_id: studentId, action }),
      }),
    remove: (teamPostId, studentId) =>
      apiRequest(`/team-members/${teamPostId}/${studentId}`, { method: 'DELETE' }),
  },
  analytics: {
    list: () => apiRequest('/analytics'),
    getById: (id) => apiRequest(`/analytics/${id}`),
  },
  queries: {
    list: () => apiRequest('/queries'),
    getById: (id) => apiRequest(`/queries/${id}`),
  },
};
