import React from 'react';
import { useNoticeStrip } from '../hooks/useNoticeStrip.js';
import { NavigationIcon } from '../constants/navigation.js';

export default function NoticeStrip() {
  const notice = useNoticeStrip();
  if (!notice) return null;

  return (
    <aside className="notice-strip" role="status" aria-live="polite">
      <NavigationIcon name="info" />
      <p>{notice.message}</p>
      <button
        type="button"
        aria-label="Dismiss notice"
        onClick={notice.dismiss}
      >
        <NavigationIcon name="close" />
      </button>
    </aside>
  );
}
