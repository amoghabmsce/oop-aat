import { createElement as h } from 'react';
import { FEATURE_FLAGS } from './profileFeatures.js';

export const NAVIGATION = Object.freeze({
  primary: [
    {
      id: 'home',
      flag: 'dashboard',
      label: 'Home',
      path: '/',
      icon: 'home',
    },
    {
      id: 'find-teammates',
      flag: 'findTeammates',
      label: 'Find Teammates',
      path: '/find-teammates',
      icon: 'users',
    },
    {
      id: 'skills',
      flag: 'skills',
      label: 'Skill Share',
      path: '/skills',
      icon: 'skill',
    },
    {
      id: 'search',
      flag: 'search',
      label: 'Search',
      path: '/search',
      icon: 'search',
    },
    {
      id: 'sessions',
      flag: 'sessions',
      label: 'Sessions',
      path: '/sessions',
      icon: 'calendar',
    },
  ],
  more: [
    {
      id: 'search',
      flag: 'search',
      label: 'Search',
      path: '/search',
      icon: 'search',
    },
    {
      id: 'messages',
      flag: 'messages',
      label: 'Messages',
      path: '/messages',
      icon: 'message',
    },
    {
      id: 'profile',
      flag: 'profile',
      label: 'Profile',
      path: '/profile',
      icon: 'profile',
    },
    {
      id: 'about',
      flag: 'about',
      label: 'About',
      path: '/about',
      icon: 'info',
    },
    {
      id: 'events',
      flag: 'events',
      label: 'Events & Fairs',
      path: '/events',
      icon: 'calendar',
    },
    {
      id: 'settings-page',
      flag: 'settingsPage',
      label: 'Settings',
      path: '/settings',
      icon: 'settings',
    },
  ],
  admin: [
    {
      id: 'admin-dashboard',
      flag: 'adminDashboard',
      label: 'Dashboard',
      path: '/admin',
      icon: 'settings',
      roles: ['admin'],
    },
  ],
});

const iconShapes = {
  home: [['path', { d: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z' }]],
  users: [
    ['path', { d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' }],
    ['circle', { cx: '9', cy: '7', r: '4' }],
    ['path', { d: 'M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' }],
  ],
  calendar: [
    ['rect', { x: '3', y: '4', width: '18', height: '17', rx: '2' }],
    ['path', { d: 'M16 2v4M8 2v4M3 10h18' }],
  ],
  message: [
    [
      'path',
      {
        d: 'M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8Z',
      },
    ],
  ],
  search: [
    ['circle', { cx: '11', cy: '11', r: '7' }],
    ['path', { d: 'm20 20-4-4' }],
  ],
  bell: [['path', { d: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4' }]],
  profile: [
    ['circle', { cx: '12', cy: '8', r: '4' }],
    ['path', { d: 'M5 21a7 7 0 0 1 14 0' }],
  ],
  info: [
    ['circle', { cx: '12', cy: '12', r: '10' }],
    ['path', { d: 'M12 16v-4m0-4h.01' }],
  ],
  settings: [
    ['circle', { cx: '12', cy: '12', r: '3' }],
    [
      'path',
      {
        d: 'm19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a7 7 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a7 7 0 0 1-1.7-1l-1.7.7-1.4-2.4L7.3 15a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a7 7 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a7 7 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z',
      },
    ],
  ],
  plus: [['path', { d: 'M12 5v14M5 12h14' }]],
  more: [
    ['circle', { cx: '5', cy: '12', r: '1' }],
    ['circle', { cx: '12', cy: '12', r: '1' }],
    ['circle', { cx: '19', cy: '12', r: '1' }],
  ],
  close: [['path', { d: 'm6 6 12 12M18 6 6 18' }]],
  sparkles: [
    ['path', { d: 'm12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z' }],
    ['path', { d: 'm19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z' }],
  ],
  skill: [
    ['path', { d: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22Z' }],
    ['path', { d: 'M4 5.5V22m5-15h7m-7 4h7' }],
  ],
  collapse: [
    ['path', { d: 'm14 18-6-6 6-6' }],
    ['path', { d: 'M20 12H8' }],
  ],
  expand: [
    ['path', { d: 'm10 18 6-6-6-6' }],
    ['path', { d: 'M4 12h12' }],
  ],
};

export function NavigationIcon({ name, size = 20 }) {
  const shapes = iconShapes[name] || iconShapes.info;

  return h(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.8,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    ...shapes.map(([tag, props], index) => h(tag, { ...props, key: index }))
  );
}

export function isNavigationEnabled(id) {
  return FEATURE_FLAGS.navigation[id] === true;
}
