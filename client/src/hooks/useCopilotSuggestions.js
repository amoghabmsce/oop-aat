import { useCallback, useEffect, useState } from 'react';
import { copilotApi } from '../api/copilotApi.js';

export function useCopilotSuggestions({ enabled = true } = {}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [rateLimited, setRateLimited] = useState(false);

  const load = useCallback(
    async ({ refresh = false } = {}) => {
      if (!enabled) {
        setLoading(false);
        return;
      }
      if (refresh) setRefreshing(true);
      else setLoading(true);

      setError(null);
      setRateLimited(false);
      try {
        const data = await copilotApi.getSuggestions({ refresh });
        setItems(Array.isArray(data?.items) ? data.items : []);
      } catch (err) {
        const code = err?.data?.error?.code || err?.code;
        if (code === 'COPILOT_RATE_LIMIT') {
          setRateLimited(true);
          setError('Refresh limit reached for today. Showing your latest suggestions.');
        } else {
          setError("Couldn't load personalized suggestions right now.");
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [enabled]
  );

  useEffect(() => {
    load({ refresh: false });
  }, [load]);

  const dismiss = useCallback(async (kind, id) => {
    setItems((prev) => prev.filter((item) => !(item.kind === kind && item.id === id)));
    try {
      await copilotApi.dismissSuggestion(kind, id);
    } catch {
      // Optimistic removal stays active
    }
  }, []);

  return {
    items,
    loading,
    refreshing,
    error,
    rateLimited,
    refresh: () => load({ refresh: true }),
    retry: () => load({ refresh: false }),
    dismiss,
  };
}
