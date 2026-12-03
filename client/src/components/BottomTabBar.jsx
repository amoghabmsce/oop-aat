import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  NAVIGATION,
  NavigationIcon,
  isNavigationEnabled,
} from '../constants/navigation.js';
import { ProfileSection } from './Sidebar.jsx';

const MOBILE_TABS = NAVIGATION.primary.filter((item) => item.id !== 'search');

export default function BottomTabBar({ user, isAuthenticated, onSignOut }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const moreButtonRef = useRef(null);
  const sheetRef = useRef(null);

  useEffect(() => {
    const updateKeyboardState = () => {
      const active = document.activeElement;
      const isEditable =
        active instanceof HTMLElement &&
        (active.matches('input, textarea, select') || active.isContentEditable);
      setKeyboardOpen(
        window.matchMedia('(max-width: 639px)').matches && Boolean(isEditable)
      );
    };
    const onFocusOut = () => window.setTimeout(updateKeyboardState, 0);
    document.addEventListener('focusin', updateKeyboardState);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', updateKeyboardState);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  useEffect(() => {
    if (!moreOpen) return undefined;
    const previousFocus = document.activeElement;
    const focusable = sheetRef.current?.querySelectorAll(
      'button:not([disabled]), a[href]'
    );
    focusable?.[0]?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMoreOpen(false);
        moreButtonRef.current?.focus();
        return;
      }
      if (event.key === 'Tab') {
        const items = sheetRef.current?.querySelectorAll(
          'button:not([disabled]), a[href]'
        );
        if (!items?.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [moreOpen]);

  return (
    <>
      <nav
        className={`profile-bottom-tabs${keyboardOpen ? ' is-keyboard-open' : ''}`}
        aria-label="Main"
        aria-hidden={keyboardOpen}
        hidden={keyboardOpen}
      >
        {MOBILE_TABS.filter((item) => isNavigationEnabled(item.flag)).map((item) => (
          <NavLink
            key={item.id}
            to={item.path}
            end={item.path === '/'}
            aria-label={item.label}
            className={({ isActive }) => (isActive ? 'is-active' : '')}
          >
            <NavigationIcon name={item.icon} size={21} />
            <span>{item.label}</span>
          </NavLink>
        ))}
        <button
          ref={moreButtonRef}
          type="button"
          className={moreOpen ? 'is-active' : ''}
          aria-label="More navigation options"
          aria-expanded={moreOpen}
          aria-controls="mobile-more-sheet"
          onClick={() => setMoreOpen((open) => !open)}
        >
          <NavigationIcon name="more" size={21} />
          <span>More</span>
        </button>
      </nav>
      {moreOpen && (
        <div
          className="mobile-more-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMoreOpen(false);
          }}
        >
          <section
            ref={sheetRef}
            className="mobile-more-sheet"
            id="mobile-more-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-more-title"
          >
            <header>
              <h2 id="mobile-more-title">More</h2>
              <button
                type="button"
                aria-label="Close more menu"
                onClick={() => setMoreOpen(false)}
              >
                <NavigationIcon name="close" />
              </button>
            </header>
            <ProfileSection user={user} className="mobile-more-profile" />
            <nav aria-label="More destinations">
              {user?.role === 'admin' &&
                NAVIGATION.admin
                  .filter((item) => isNavigationEnabled(item.flag))
                  .map((item) => (
                    <NavLink
                      key={item.id}
                      to={item.path}
                      onClick={() => setMoreOpen(false)}
                    >
                      <NavigationIcon name={item.icon} />
                      <span>Admin {item.label}</span>
                    </NavLink>
                  ))}
              <NavLink to="/about" onClick={() => setMoreOpen(false)}>
                <NavigationIcon name="info" />
                <span>About Campus Connect</span>
              </NavLink>
            </nav>
            {isAuthenticated ? (
              <button type="button" className="mobile-more-signout" onClick={onSignOut}>
                Log out
              </button>
            ) : (
              <Link
                className="mobile-more-signout"
                to="/login"
                onClick={() => setMoreOpen(false)}
              >
                Sign in
              </Link>
            )}
          </section>
        </div>
      )}
    </>
  );
}
