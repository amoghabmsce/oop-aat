import React, { useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { NAVIGATION, NavigationIcon } from '../constants/navigation.js';

const MOBILE_PRIMARY = NAVIGATION.primary.slice(0, 4);
const MOBILE_MORE = NAVIGATION.primary.slice(4);

export default function BottomTabBar() {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreButtonRef = useRef(null);
  const sheetRef = useRef(null);

  useEffect(() => {
    if (!moreOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMoreOpen(false);
        moreButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [moreOpen]);

  return (
    <>
      <nav className="profile-bottom-tabs" aria-label="Main">
        {MOBILE_PRIMARY.map((item) => (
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
            <nav aria-label="More destinations">
              {MOBILE_MORE.map((item) => (
                <NavLink key={item.id} to={item.path} onClick={() => setMoreOpen(false)}>
                  <NavigationIcon name={item.icon} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </section>
        </div>
      )}
    </>
  );
}
