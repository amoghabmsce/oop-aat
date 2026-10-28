import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * BackButton - Campus Atlas Design System Component
 * Variants: 'with-label' | 'label-only' | 'icon-only'
 * States: 'default' | 'hover' | 'pressed' | 'focus' | 'disabled'
 * Minimum 44x44px touch target.
 */
export default function BackButton({
  variant = 'with-label',
  label = 'Back',
  fallbackTarget = '/',
  accessibleName,
  forcedState,
  disabled = false,
  isRTL = false,
  onClick,
  className = '',
  style,
}) {
  const navigate = useNavigate();
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const effectiveDisabled = disabled || forcedState === 'disabled';
  const effectiveHovered = !effectiveDisabled && (forcedState === 'hover' || isHovered);
  const effectivePressed = !effectiveDisabled && (forcedState === 'pressed' || isPressed);
  const effectiveFocused = !effectiveDisabled && (forcedState === 'focus' || isFocused);

  const handleClick = (e) => {
    if (effectiveDisabled) return;
    if (onClick) {
      onClick(e);
      return;
    }
    // Standard back behavior: if history exists, go back; else fallback
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate(fallbackTarget);
    }
  };

  const computedAriaLabel =
    accessibleName ||
    (variant === 'icon-only'
      ? `Go back to ${label || 'previous page'}`
      : undefined);

  return (
    <button
      type="button"
      disabled={effectiveDisabled}
      aria-label={computedAriaLabel}
      title={computedAriaLabel || label}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setIsPressed(false);
      }}
      onMouseDown={() => setIsPressed(true)}
      onMouseUp={() => setIsPressed(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      className={`atlas-back-button group relative inline-flex items-center justify-center font-sans font-medium text-[15px] select-none transition-all duration-150 cursor-pointer disabled:cursor-not-allowed ${className}`}
      style={{
        minWidth: '44px',
        minHeight: '44px',
        borderRadius: '10px',
        padding: variant === 'icon-only' ? '10px' : '8px 14px 8px 10px',
        gap: '8px',
        backgroundColor: effectiveDisabled
          ? 'transparent'
          : effectiveHovered
            ? 'var(--color-soft-hover, #EAF5ED)'
            : 'transparent',
        color: effectiveDisabled ? 'var(--color-border-strong, #7A9692)' : 'var(--color-primary, #16766D)',
        transform: effectivePressed ? 'scale(0.97)' : 'scale(1)',
        outline: effectiveFocused ? '2px solid var(--color-primary, #16766D)' : 'none',
        outlineOffset: effectiveFocused ? '2px' : '0px',
        border: 'none',
        ...style,
      }}
      data-figma-component="BackButton"
      data-figma-variant={variant}
      data-figma-state={
        effectiveDisabled
          ? 'disabled'
          : effectivePressed
            ? 'pressed'
            : effectiveHovered
              ? 'hover'
              : effectiveFocused
                ? 'focus'
                : 'default'
      }
    >
      {/* Icon: Arrow-left outline */}
      {variant !== 'label-only' && (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 transition-transform duration-150"
          style={{
            transform: isRTL ? 'scaleX(-1)' : 'none',
          }}
          aria-hidden="true"
        >
          <path d="M19 12H5" />
          <path d="M12 19l-7-7 7-7" />
        </svg>
      )}

      {/* Label */}
      {variant !== 'icon-only' && (
        <span className="leading-tight tracking-[-0.01em]">{label}</span>
      )}
    </button>
  );
}
