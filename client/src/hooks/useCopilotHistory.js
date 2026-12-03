import { useCallback, useEffect, useRef, useState } from 'react';
import { copilotApi } from '../api/copilotApi.js';

export function groupConversationsByDate(conversations = []) {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOf7Days = startOfToday - 7 * 24 * 60 * 60 * 1000;

  const groups = {
    Today: [],
    Yesterday: [],
    'Previous 7 days': [],
    Older: [],
  };

  for (const conv of conversations) {
    const ts = conv.lastMessageAt ? new Date(conv.lastMessageAt).getTime() : 0;
    if (ts >= startOfToday) groups.Today.push(conv);
    else if (ts >= startOfYesterday) groups.Yesterday.push(conv);
    else if (ts >= startOf7Days) groups['Previous 7 days'].push(conv);
    else groups.Older.push(conv);
  }

  return Object.entries(groups).filter(([, list]) => list.length > 0);
}

export function useCopilotHistory() {
  const [conversations, setConversations] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [search, setSearch] = useState('');
  const [filterChip, setFilterChip] = useState('all'); // 'all' | 'pinned' | 'team' | 'tutoring'
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const [selectedId, setSelectedId] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [pendingDelete, setPendingDelete] = useState(null); // { conv, timerId }
  const pendingDeleteRef = useRef(null);

  const commitDelete = useCallback(async (convId) => {
    try {
      await copilotApi.deleteConversation(convId);
    } catch {
      // Silently ignore if already gone
    }
  }, []);

  // Flush pending delete on unmount
  useEffect(() => {
    return () => {
      if (pendingDeleteRef.current) {
        window.clearTimeout(pendingDeleteRef.current.timerId);
        commitDelete(pendingDeleteRef.current.conv.id);
      }
    };
  }, [commitDelete]);

  const fetchList = useCallback(
    async ({ cursor = null, append = false } = {}) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      try {
        const params = { search, cursor };
        if (filterChip === 'pinned') params.pinned = true;
        else if (filterChip === 'team' || filterChip === 'tutoring') {
          params.category = filterChip;
        }

        const data = await copilotApi.listConversations(params);
        const list = Array.isArray(data?.conversations) ? data.conversations : [];

        setConversations((prev) => (append ? [...prev, ...list] : list));
        setNextCursor(data?.nextCursor || null);

        if (!append && list.length > 0) {
          setSelectedId((cur) =>
            cur && list.some((c) => c.id === cur) ? cur : list[0].id
          );
        } else if (!append && list.length === 0) {
          setSelectedId(null);
          setSelectedDetail(null);
        }
      } catch (err) {
        setError(err?.message || 'Unable to load chat history.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [search, filterChip]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchList({ append: false });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fetchList]);

  const loadConversationDetail = useCallback(async (id) => {
    if (!id) {
      setSelectedDetail(null);
      return;
    }
    setSelectedId(id);
    setDetailLoading(true);
    try {
      const data = await copilotApi.getConversation(id);
      setSelectedDetail(data);
    } catch {
      setSelectedDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadConversationDetail(selectedId);
    }
  }, [selectedId, loadConversationDetail]);

  const togglePin = useCallback(
    async (conv) => {
      const nextPinned = !conv.pinned;
      setConversations((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, pinned: nextPinned } : c))
      );
      try {
        await copilotApi.updateConversation(conv.id, { pinned: nextPinned });
        fetchList({ append: false });
      } catch {
        // Revert on failure
        setConversations((prev) =>
          prev.map((c) => (c.id === conv.id ? { ...c, pinned: conv.pinned } : c))
        );
      }
    },
    [fetchList]
  );

  const renameConversation = useCallback(
    async (id, newTitle) => {
      const trimmed = String(newTitle || '')
        .trim()
        .slice(0, 60);
      if (!trimmed) return false;
      try {
        const data = await copilotApi.updateConversation(id, { title: trimmed });
        setConversations((prev) =>
          prev.map((c) => (c.id === id ? { ...c, title: data.conversation.title } : c))
        );
        if (selectedDetail?.conversation?.id === id) {
          setSelectedDetail((prev) =>
            prev
              ? {
                  ...prev,
                  conversation: { ...prev.conversation, title: data.conversation.title },
                }
              : prev
          );
        }
        return true;
      } catch {
        return false;
      }
    },
    [selectedDetail]
  );

  const deleteWithUndo = useCallback(
    (conv) => {
      // If a previous delete was pending, flush it immediately
      if (pendingDeleteRef.current) {
        window.clearTimeout(pendingDeleteRef.current.timerId);
        commitDelete(pendingDeleteRef.current.conv.id);
      }

      setConversations((prev) => prev.filter((c) => c.id !== conv.id));
      if (selectedId === conv.id) {
        setSelectedId(null);
        setSelectedDetail(null);
      }

      const timerId = window.setTimeout(() => {
        commitDelete(conv.id);
        pendingDeleteRef.current = null;
        setPendingDelete(null);
      }, 5000);

      const entry = { conv, timerId };
      pendingDeleteRef.current = entry;
      setPendingDelete(entry);
    },
    [commitDelete, selectedId]
  );

  const undoDelete = useCallback(() => {
    if (!pendingDeleteRef.current) return;
    window.clearTimeout(pendingDeleteRef.current.timerId);
    const restored = pendingDeleteRef.current.conv;
    pendingDeleteRef.current = null;
    setPendingDelete(null);
    setConversations((prev) => [restored, ...prev]);
    setSelectedId(restored.id);
  }, []);

  const clearAll = useCallback(async () => {
    if (pendingDeleteRef.current) {
      window.clearTimeout(pendingDeleteRef.current.timerId);
      pendingDeleteRef.current = null;
      setPendingDelete(null);
    }
    await copilotApi.clearConversations();
    setConversations([]);
    setSelectedId(null);
    setSelectedDetail(null);
    setNextCursor(null);
  }, []);

  return {
    conversations,
    groupedConversations: groupConversationsByDate(conversations),
    nextCursor,
    search,
    setSearch,
    filterChip,
    setFilterChip,
    loading,
    loadingMore,
    error,
    selectedId,
    setSelectedId,
    selectedDetail,
    detailLoading,
    pendingDelete: pendingDelete?.conv || null,
    loadMore: () => nextCursor && fetchList({ cursor: nextCursor, append: true }),
    retry: () => fetchList({ append: false }),
    togglePin,
    renameConversation,
    deleteWithUndo,
    undoDelete,
    clearAll,
  };
}
