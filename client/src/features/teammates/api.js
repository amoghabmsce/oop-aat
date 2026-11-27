import React, { useState, useEffect, useCallback, useRef } from 'react';
import { apiRequest } from '../../api/client.js';

/**
 * Standard error messages mapped from backend error codes.
 */
export const ERROR_MESSAGES = {
  LIMIT: "You're in 3 teams. Leave one to join another.",
  FULL: 'Team full',
  APPLICANT_LIMIT: 'Already in 3 teams',
  CLOSED: 'Closed',
  EXPIRED: 'Change the apply-by date to reopen.',
  DUPLICATE: 'You already requested to join or are a member.',
  FORBIDDEN: "You don't have permission to perform this action.",
  NOT_FOUND: "This team request isn't available.",
  INVALID: 'Please check your inputs and try again.',
  NETWORK: 'Network error. Please check your connection.',
};

/**
 * Extracts a user-facing error message from an API error.
 */
export function mapErrorMessage(err, fallback = 'An unexpected error occurred.') {
  if (!err) return fallback;
  const code = err.data?.error?.code || err.code;
  if (code && ERROR_MESSAGES[code]) {
    return ERROR_MESSAGES[code];
  }
  // Generic network error detection
  if (err.message && /failed to fetch|network|offline/i.test(err.message)) {
    return ERROR_MESSAGES.NETWORK;
  }
  // Server error message if available, else fallback
  return err.data?.error?.message || err.message || fallback;
}

/* =====================================================================
   Endpoints
   ===================================================================== */

export async function listTeammatePosts({
  q = '',
  view = 'all',
  cursor = null,
  limit = 10,
} = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (view && view !== 'all') params.set('view', view);
  if (cursor) params.set('cursor', cursor);
  if (limit) params.set('limit', String(limit));

  const queryStr = params.toString() ? `?${params.toString()}` : '';
  const response = await apiRequest(`/teammates${queryStr}`);
  return response.data;
}

export async function getTeammatePost(id) {
  const response = await apiRequest(`/teammates/${id}`);
  return response.data;
}

export async function getMyTeamCount() {
  const response = await apiRequest('/teammates/my-team-count');
  return response.data.count;
}

export async function createTeammatePost(payload) {
  const response = await apiRequest('/teammates', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function setTeammatePostStatus(id, status) {
  const response = await apiRequest(`/teammates/${id}/status`, {
    method: 'POST',
    body: JSON.stringify({ status }),
  });
  return response.data;
}

export async function deleteTeammatePost(id) {
  const response = await apiRequest(`/teammates/${id}`, {
    method: 'DELETE',
  });
  return response.data;
}

export async function requestToJoinTeam(id) {
  const response = await apiRequest(`/teammates/${id}/join`, {
    method: 'POST',
  });
  return response.data;
}

export async function cancelJoinRequest(id) {
  const response = await apiRequest(`/teammates/${id}/join`, {
    method: 'DELETE',
  });
  return response.data;
}

export async function admitApplicant(postId, applicantId) {
  const response = await apiRequest(
    `/teammates/${postId}/applicants/${applicantId}/admit`,
    {
      method: 'POST',
    }
  );
  return response.data;
}

export async function declineApplicant(postId, applicantId) {
  const response = await apiRequest(
    `/teammates/${postId}/applicants/${applicantId}/decline`,
    {
      method: 'POST',
    }
  );
  return response.data;
}

export async function leaveTeam(id) {
  const response = await apiRequest(`/teammates/${id}/leave`, {
    method: 'POST',
  });
  return response.data;
}

export async function removeTeamMember(postId, memberId) {
  const response = await apiRequest(`/teammates/${postId}/members/${memberId}`, {
    method: 'DELETE',
  });
  return response.data;
}

/* =====================================================================
   Custom Hooks
   ===================================================================== */

/**
 * Hook for managing the list of teammate posts with cursor pagination and search/filter.
 */
export function useTeamPosts({ q = '', view = 'all', limit = 10 } = {}) {
  const [posts, setPosts] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [myTeamCount, setMyTeamCount] = useState(0);
  const [stats, setStats] = useState({
    activeOpportunities: 0,
    hostedCount: 0,
    openTeamsCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [joiningPostId, setJoiningPostId] = useState(null);

  const fetchPosts = useCallback(
    async (reset = true, cursor = null) => {
      try {
        if (reset) {
          setLoading(true);
          setError(null);
        } else {
          setLoadingMore(true);
        }

        const data = await listTeammatePosts({
          q,
          view,
          cursor,
          limit,
        });

        if (reset) {
          setPosts(data.items || []);
        } else {
          setPosts((prev) => [...prev, ...(data.items || [])]);
        }
        setNextCursor(data.nextCursor || null);
        setMyTeamCount(data.myTeamCount || 0);
        if (data.stats) {
          setStats(data.stats);
        }
      } catch (err) {
        const msg = mapErrorMessage(err, 'Failed to load team requests.');
        if (reset) {
          setError(msg);
        } else {
          setToastMessage(msg);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [q, view, limit]
  );

  useEffect(() => {
    fetchPosts(true, null);
  }, [fetchPosts]);

  const loadMore = useCallback(() => {
    if (nextCursor && !loadingMore) {
      fetchPosts(false, nextCursor);
    }
  }, [nextCursor, loadingMore, fetchPosts]);

  const handleJoin = async (postId) => {
    try {
      setJoiningPostId(postId);
      await requestToJoinTeam(postId);
      // In-place update
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, viewerState: 'pending' } : p))
      );
      setToastMessage('Request sent');
    } catch (err) {
      const code = err.data?.error?.code || err.code;
      const msg = mapErrorMessage(err, 'Failed to send request.');
      setToastMessage(msg);

      // On LIMIT, FULL, CLOSED, or DUPLICATE, refresh that specific card
      if (['LIMIT', 'FULL', 'CLOSED', 'DUPLICATE'].includes(code)) {
        try {
          const freshData = await getTeammatePost(postId);
          if (freshData?.post) {
            setPosts((prev) => prev.map((p) => (p.id === postId ? freshData.post : p)));
          }
          if (freshData?.myTeamCount !== undefined) {
            setMyTeamCount(freshData.myTeamCount);
          }
        } catch {
          // Keep current card state if refresh fails
        }
      }
    } finally {
      setJoiningPostId(null);
    }
  };

  return {
    posts,
    setPosts,
    nextCursor,
    myTeamCount,
    stats,
    loading,
    loadingMore,
    error,
    toastMessage,
    setToastMessage,
    joiningPostId,
    loadMore,
    handleJoin,
    refetch: () => fetchPosts(true, null),
  };
}

/**
 * Hook for managing a single teammate post's detail view, members, applicants, and actions.
 */
export function useTeamPost(id) {
  const [post, setPost] = useState(null);
  const [members, setMembers] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [myTeamCount, setMyTeamCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [actionInProgress, setActionInProgress] = useState(false);

  const fetchPost = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getTeammatePost(id);
      setPost(data.post);
      setMembers(data.members || []);
      setApplicants(data.applicants || []);
      setMyTeamCount(data.myTeamCount || 0);
    } catch (err) {
      setError(mapErrorMessage(err, "This team request isn't available."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchPost();
    }
  }, [id, fetchPost]);

  const runAction = async (actionFn, successToast, optimisticFn) => {
    try {
      setActionInProgress(true);
      if (optimisticFn) optimisticFn();
      await actionFn();
      await fetchPost();
      if (successToast) setToastMessage(successToast);
      return { success: true };
    } catch (err) {
      const msg = mapErrorMessage(err);
      setToastMessage(msg);
      return { success: false, error: msg, code: err.data?.error?.code || err.code };
    } finally {
      setActionInProgress(false);
    }
  };

  const join = () => runAction(() => requestToJoinTeam(id), 'Request sent');
  const cancelJoin = () => runAction(() => cancelJoinRequest(id), 'Request cancelled');
  const admit = (applicantId) =>
    runAction(() => admitApplicant(id, applicantId), 'Applicant admitted');
  const decline = (applicantId) =>
    runAction(() => declineApplicant(id, applicantId), 'Applicant declined');
  const leave = () => runAction(() => leaveTeam(id), 'You left the team');
  const removeMember = (memberId) =>
    runAction(() => removeTeamMember(id, memberId), 'Member removed');
  const changeStatus = (newStatus) =>
    runAction(
      () => setTeammatePostStatus(id, newStatus),
      newStatus === 'closed' ? 'Team requests closed' : 'Team requests reopened'
    );
  const deletePost = () =>
    runAction(() => deleteTeammatePost(id), 'Team request deleted');

  return {
    post,
    setPost,
    members,
    applicants,
    myTeamCount,
    loading,
    error,
    toastMessage,
    setToastMessage,
    actionInProgress,
    refetch: fetchPost,
    join,
    cancelJoin,
    admit,
    decline,
    leave,
    removeMember,
    changeStatus,
    deletePost,
  };
}
