import { useCallback, useEffect, useState } from 'react';
import { copilotApi } from '../api/copilotApi.js';

const STARTER_POOL = [
  'Teams looking for a React developer',
  'Someone to teach me Figma',
  'Hackathons happening this month',
  'Skills I could teach or share',
  'Python and ML study partners',
  'Design collaborators for a project',
];

const MAX_CHARS = 300;
const REFUSAL_TEXT =
  'I can help with Campus Connect, your profile, skills, teammates and campus ideas. Try asking about one of those.';
const LEGACY_REFUSAL_TEXT =
  'I can only help you find things on Campus Connect. Try asking about skills, teammates or events.';
const FALLBACK_TEXT = "I couldn't find that right now. Please try again.";
export const COPILOT_COMPOSER_PLACEHOLDER = 'Ask Copilot anything about Campus Connect';
export const COPILOT_COMPOSER_FOOTER =
  'Ask about Campus Connect, your profile, skills, teammates or ideas.';

export function useCopilotChat({ continueConversationId = null } = {}) {
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [errorState, setErrorState] = useState(null); // { type, message, retryAfterSeconds, resetAt }
  const [lastFailedText, setLastFailedText] = useState('');
  const [starterOffset, setStarterOffset] = useState(0);
  const [dismissedIds, setDismissedIds] = useState(() => new Set());
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Cooldown countdown ticker
  useEffect(() => {
    if (errorState?.type !== 'cooldown' || !errorState.retryAfterSeconds)
      return undefined;
    const timer = window.setInterval(() => {
      setErrorState((prev) => {
        if (!prev || prev.type !== 'cooldown') return prev;
        if (prev.retryAfterSeconds <= 1) return null;
        return { ...prev, retryAfterSeconds: prev.retryAfterSeconds - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [errorState?.type]);

  // Load existing conversation when continuing from History
  useEffect(() => {
    if (!continueConversationId) return;
    let cancelled = false;
    setLoadingConversation(true);
    setErrorState(null);
    copilotApi
      .getConversation(continueConversationId)
      .then((data) => {
        if (cancelled) return;
        setConversationId(data.conversation.id);
        setMessages(
          (data.messages || []).map((m) => ({
            id: m.id,
            role: m.role,
            text: m.text,
            items: m.items || [],
            refineChips: m.refineChips || [],
            type: m.type || 'normal',
            createdAt: m.createdAt,
          }))
        );
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorState({
          type: 'generic',
          message: err?.message || FALLBACK_TEXT,
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingConversation(false);
      });
    return () => {
      cancelled = true;
    };
  }, [continueConversationId]);

  const starterChips = [
    STARTER_POOL[starterOffset % STARTER_POOL.length],
    STARTER_POOL[(starterOffset + 1) % STARTER_POOL.length],
    STARTER_POOL[(starterOffset + 2) % STARTER_POOL.length],
    STARTER_POOL[(starterOffset + 3) % STARTER_POOL.length],
  ];

  const shuffleStarters = useCallback(() => {
    setStarterOffset((prev) => (prev + 2) % STARTER_POOL.length);
  }, []);

  const startNewChat = useCallback(() => {
    setConversationId(null);
    setMessages([]);
    setErrorState(null);
    setLastFailedText('');
    setDraft('');
  }, []);

  const updateDraft = useCallback((value) => {
    setDraft(String(value).slice(0, MAX_CHARS));
  }, []);

  const sendMessage = useCallback(
    async (rawText) => {
      const text = String(rawText ?? draft)
        .replace(/[\x00-\x1F\x7F]/g, ' ')
        .trim();
      if (!text || text.length > MAX_CHARS || loading) return;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOffline(true);
        setErrorState({
          type: 'offline',
          message: 'You appear to be offline. Reconnect to search Campus Connect.',
        });
        return;
      }

      setErrorState(null);
      setLastFailedText('');
      setDraft('');

      const optimisticUserMsg = {
        id: `temp-u-${Date.now()}`,
        role: 'user',
        text,
        items: [],
        refineChips: [],
        type: 'normal',
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticUserMsg]);
      setLoading(true);

      try {
        const data = await copilotApi.sendMessage({
          message: text,
          conversationId,
        });

        setConversationId(data.conversationId);
        const reply = data.reply || {};
        const replyText = reply.answer ?? reply.summary ?? FALLBACK_TEXT;
        const isRefusal =
          reply.type === 'refusal' ||
          replyText === REFUSAL_TEXT ||
          replyText === LEGACY_REFUSAL_TEXT;
        const isFallback = reply.type === 'fallback' || replyText === FALLBACK_TEXT;
        const items = Array.isArray(reply.items) ? reply.items : [];
        const resolvedType = isRefusal
          ? 'refusal'
          : isFallback
            ? 'fallback'
            : reply.type || (items.length > 0 ? 'results' : 'answer');

        const assistantMsg = {
          id: `temp-a-${Date.now()}`,
          role: 'assistant',
          text: replyText,
          items,
          refineChips: Array.isArray(reply.refineChips) ? reply.refineChips : [],
          homeFilter: reply.homeFilter || null,
          type: resolvedType,
          createdAt: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        const code = err?.data?.error?.code || err?.code;
        setLastFailedText(text);

        if (code === 'COPILOT_COOLDOWN') {
          setErrorState({
            type: 'cooldown',
            message: 'Too many off-topic requests. Please wait before trying again.',
            retryAfterSeconds: err?.data?.error?.retryAfterSeconds || 600,
          });
        } else if (code === 'COPILOT_RATE_LIMIT') {
          const isDaily = String(err?.data?.error?.message || '')
            .toLowerCase()
            .includes('daily');
          setErrorState({
            type: isDaily ? 'daily_limit' : 'rate_limit',
            message:
              err?.data?.error?.message ||
              'You have reached the request limit. Please try again later.',
            resetAt: err?.data?.error?.resetAt || null,
          });
        } else if (code === 'AUTH_SESSION_EXPIRED' || err?.status === 401) {
          setErrorState({
            type: 'session_expired',
            message: 'Your session expired. Please log in again.',
          });
        } else {
          setErrorState({
            type: 'generic',
            message: FALLBACK_TEXT,
          });
        }
      } finally {
        setLoading(false);
      }
    },
    [conversationId, draft, loading]
  );

  const retryLast = useCallback(() => {
    if (!lastFailedText) return;
    sendMessage(lastFailedText);
  }, [lastFailedText, sendMessage]);

  const dismissCard = useCallback(async (kind, id) => {
    setDismissedIds((prev) => {
      const next = new Set(prev);
      next.add(`${kind}:${id}`);
      return next;
    });
    try {
      await copilotApi.dismissSuggestion(kind, id);
    } catch {
      // Keep dismissed locally even if network fails
    }
  }, []);

  const visibleMessages = messages.map((m) => ({
    ...m,
    items: (m.items || []).filter((item) => !dismissedIds.has(`${item.kind}:${item.id}`)),
  }));

  return {
    conversationId,
    messages: visibleMessages,
    draft,
    maxChars: MAX_CHARS,
    loading,
    loadingConversation,
    errorState,
    canRetry: Boolean(lastFailedText) && errorState?.type === 'generic',
    isOffline,
    starterChips,
    shuffleStarters,
    updateDraft,
    sendMessage,
    retryLast,
    startNewChat,
    dismissCard,
  };
}
