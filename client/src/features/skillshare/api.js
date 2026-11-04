import { apiRequest } from '../../api/client.js';

/**
 * Skill Share API Client
 * Single place for all Skill Share network requests.
 * Aligns strictly with docs/api/skill-share.md
 */

// 1. Explore Posts
export async function getSkillPosts(params = {}) {
  const searchParams = new URLSearchParams();
  if (params.q?.trim()) searchParams.set('q', params.q.trim());
  if (params.category && params.category !== 'All') {
    searchParams.set('category', params.category);
  }
  if (params.type && (params.type === 'teach' || params.type === 'learn')) {
    searchParams.set('type', params.type);
  }

  const qs = searchParams.toString();
  const url = qs ? `/skills/posts?${qs}` : '/skills/posts';
  const res = await apiRequest(url);
  return res.data; // { posts: [...], limitReached: boolean }
}

// 2. Get Single Post
export async function getSkillPost(id) {
  const res = await apiRequest(`/skills/posts/${id}`);
  return res.data.post;
}

// 3. Create Post
export async function createSkillPost(postData) {
  const res = await apiRequest('/skills/posts', {
    method: 'POST',
    body: JSON.stringify(postData),
  });
  return res.data.post;
}

// 4. Close Post
export async function closeSkillPost(id) {
  const res = await apiRequest(`/skills/posts/${id}/close`, {
    method: 'PATCH',
  });
  return res.data.post;
}

// 5. Reopen Post
export async function reopenSkillPost(id) {
  const res = await apiRequest(`/skills/posts/${id}/reopen`, {
    method: 'PATCH',
  });
  return res.data.post;
}

// 6. Delete Post
export async function deleteSkillPost(id) {
  const res = await apiRequest(`/skills/posts/${id}`, {
    method: 'DELETE',
  });
  return res;
}

// 7. Create Request to Connect
export async function createSkillRequest({ postId, message }) {
  const body = { postId };
  if (message !== undefined) body.message = message;
  const res = await apiRequest('/skills/requests', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return res.data.request;
}

// 8. List My Requests (Incoming and Sent)
export async function getSkillRequests() {
  const res = await apiRequest('/skills/requests');
  return res.data; // { incoming: [...], outgoing: [...] }
}

// 9. Get Incoming Pending Request Count (for Tab Badge)
export async function getPendingRequestCount() {
  const res = await apiRequest('/skills/requests/pending-count');
  return res.data?.pendingCount || 0;
}

// 10. Confirm Request
export async function confirmSkillRequest(id) {
  const res = await apiRequest(`/skills/requests/${id}/confirm`, {
    method: 'PATCH',
  });
  return res.data.request;
}

// 11. Decline Request
export async function declineSkillRequest(id) {
  const res = await apiRequest(`/skills/requests/${id}/decline`, {
    method: 'PATCH',
  });
  return res.data.request;
}

// 12. Cancel Pending Request
export async function cancelSkillRequest(id) {
  const res = await apiRequest(`/skills/requests/${id}/cancel`, {
    method: 'PATCH',
  });
  return res.data.request;
}

// 13. Cancel Confirmed Connection
export async function cancelSkillConnection(id) {
  const res = await apiRequest(`/skills/requests/${id}/cancel-connection`, {
    method: 'PATCH',
  });
  return res.data.request;
}

// 14. Create Session
export async function createSkillSession(sessionData) {
  const res = await apiRequest('/skills/sessions', {
    method: 'POST',
    body: JSON.stringify(sessionData),
  });
  return res.data; // { session: {...}, conflict: boolean }
}

// 15. Cancel Session
export async function cancelSkillSession(id) {
  const res = await apiRequest(`/skills/sessions/${id}/cancel`, {
    method: 'PATCH',
  });
  return res.data.session;
}

// 16. My Upcoming Sessions
export async function getUpcomingSessions() {
  const res = await apiRequest('/skills/sessions/upcoming');
  return res.data.sessions || [];
}

