import { useCallback, useEffect, useState } from 'react';

export function useResourceList(fetcher, initialParams = {}) {
  const [params, setParams] = useState({ page: 1, limit: 15, ...initialParams });
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sqlInfo, setSqlInfo] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetcher(params);
      setItems(res.data || []);
      if (res.pagination) setPagination(res.pagination);
      if (res.sql) setSqlInfo({ operation: 'READ', sql: res.sql, params: res.params });
    } catch (err) {
      setError(err.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  }, [fetcher, params]);

  useEffect(() => {
    load();
  }, [load]);

  const updateParams = (patch) => {
    setParams((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));
  };

  return {
    items,
    pagination,
    params,
    loading,
    error,
    sqlInfo,
    setSqlInfo,
    updateParams,
    reload: load,
  };
}
