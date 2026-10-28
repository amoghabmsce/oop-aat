import React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * HistoryArrows - Campus Atlas Component for Desktop PWA / Installed App mode
 */
export default function HistoryArrows({
  canGoBack = true,
  canGoForward = false,
  onBack,
  onForward,
  forcedBackState,
  forcedForwardState,
  isRTL = false,
  className = '',
}) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) return onBack();
    navigate(-1);
  };

  const handleForward = () => {
    if (onForward) return onForward();
    navigate(1);
  };

  const isBackDisabled = forcedBackState === 'disabled' || (!forcedBackState && !canGoBack);
  const isForwardDisabled = forcedForwardState === 'disabled' || (!forcedForwardState && !canGoForward);

  return (
    <div
      className={`inline-flex items-center gap-1 pl-3 border-l border-[#D2DFDA] ${className}`}
      data-figma-component="HistoryArrows"
      aria-label="Navigation history"
      role="group"
    >
      {/* Back button */}
      <button
        type="button"
        disabled={isBackDisabled}
        onClick={isBackDisabled ? undefined : handleBack}
        title="Back (Alt+Left)"
        aria-label="Back"
        className="w-[44px] h-[44px] rounded-[10px] inline-flex items-center justify-center transition-all duration-150 cursor-pointer disabled:cursor-not-allowed hover:bg-[#EAF5ED] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#16766D] focus-visible:outline-offset-2"
        style={{
          color: isBackDisabled ? '#7A9692' : '#16766D',
          opacity: isBackDisabled ? 0.45 : 1,
          backgroundColor: forcedBackState === 'hover' ? '#EAF5ED' : 'transparent',
          border: 'none',
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transform: isRTL ? 'scaleX(-1)' : 'none' }}
          aria-hidden="true"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>

      {/* Forward button */}
      <button
        type="button"
        disabled={isForwardDisabled}
        onClick={isForwardDisabled ? undefined : handleForward}
        title="Forward (Alt+Right)"
        aria-label="Forward"
        className="w-[44px] h-[44px] rounded-[10px] inline-flex items-center justify-center transition-all duration-150 cursor-pointer disabled:cursor-not-allowed hover:bg-[#EAF5ED] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#16766D] focus-visible:outline-offset-2"
        style={{
          color: isForwardDisabled ? '#7A9692' : '#16766D',
          opacity: isForwardDisabled ? 0.45 : 1,
          backgroundColor: forcedForwardState === 'hover' ? '#EAF5ED' : 'transparent',
          border: 'none',
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transform: isRTL ? 'scaleX(-1)' : 'none' }}
          aria-hidden="true"
        >
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>
    </div>
  );
}
