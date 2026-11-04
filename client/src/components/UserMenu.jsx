import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { NavigationIcon } from '../constants/navigation.js';

export default function UserMenu({ collapsed = false, onSignOut }) {
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const [open, setOpen] = useState(false);

  const focusItems = () =>
    menuRef.current?.querySelectorAll('[role="menuitem"]:not([disabled])');

  useEffect(() => {
    if (open) requestAnimationFrame(() => focusItems()?.[0]?.focus());
  }, [open]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (open && !menuRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  const showMenu = () => {
    setOpen(true);
  };

  const hideMenu = (restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      hideMenu(true);
      return;
    }
    const items = [...(focusItems() || [])];
    if (!items.length) return;
    const index = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      items[(index + direction + items.length) % items.length].focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items.at(-1).focus();
    }
  };

  return (
    <div ref={menuRef} className="user-menu settings-menu" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        className="user-menu-trigger settings-menu-trigger"
        aria-label="Settings"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="settings-menu-content"
        title={collapsed ? 'Settings' : undefined}
        data-label={collapsed ? 'Settings' : undefined}
        onClick={() => (open ? hideMenu() : showMenu())}
      >
        <NavigationIcon name="settings" />
        <span>Settings</span>
      </button>
      {open && (
        <div
          className="user-menu-content settings-menu-content"
          id="settings-menu-content"
          role="menu"
          aria-label="Settings menu"
        >
          <Link to="/about" role="menuitem" onClick={() => hideMenu()}>
            About Campus Connect
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              hideMenu();
              onSignOut();
            }}
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
