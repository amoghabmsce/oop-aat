import { useCallback, useState } from 'react';

const DEVELOPMENT_NOTICE = {
  id: 'home-layout-check',
  message: 'Campus Connect updates will appear here.',
};

function wasDismissed(id) {
  try {
    return window.sessionStorage.getItem(`notice-strip:${id}`) === 'dismissed';
  } catch {
    return false;
  }
}

export function useNoticeStrip() {
  const notice = import.meta.env.DEV ? DEVELOPMENT_NOTICE : null;
  const [dismissedId, setDismissedId] = useState(() =>
    notice ? (wasDismissed(notice.id) ? notice.id : null) : null
  );

  // Real notification delivery will plug in here when the notifications service exists.
  const dismiss = useCallback((id) => {
    try {
      window.sessionStorage.setItem(`notice-strip:${id}`, 'dismissed');
    } catch {
      // Session storage is optional; the current dismissal still applies.
    }
    setDismissedId(id);
  }, []);

  return notice && dismissedId !== notice.id
    ? { ...notice, dismiss: () => dismiss(notice.id) }
    : null;
}
