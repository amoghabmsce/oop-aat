import { createElement as h } from 'react';

export const NAVIGATION = Object.freeze({
  primary: [
    { id: 'dashboard', label: 'Dashboard', path: '/', icon: 'home' },
    { id: 'students', label: 'Students', path: '/students', icon: 'profile' },
    { id: 'skill-share', label: 'Skill Share', path: '/skill-share', icon: 'skill' },
    { id: 'skill-requests', label: 'Skill Requests', path: '/skill-requests', icon: 'inbox' },
    { id: 'sessions', label: 'Sessions', path: '/sessions', icon: 'calendar' },
    { id: 'teams', label: 'Teams', path: '/teams', icon: 'users' },
    { id: 'lookups', label: 'Lookups', path: '/lookups', icon: 'layers' },
    { id: 'analytics', label: 'Analytics', path: '/analytics', icon: 'chart' },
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
  profile: [
    ['circle', { cx: '12', cy: '8', r: '4' }],
    ['path', { d: 'M5 21a7 7 0 0 1 14 0' }],
  ],
  skill: [
    ['path', { d: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22Z' }],
    ['path', { d: 'M4 5.5V22m5-15h7m-7 4h7' }],
  ],
  inbox: [
    ['path', { d: 'M4 4h16v12H4z' }],
    ['path', { d: 'M4 16l3 4h10l3-4' }],
  ],
  layers: [
    ['polygon', { points: '12 2 2 7 12 12 22 7 12 2' }],
    ['polyline', { points: '2 12 12 17 22 12' }],
    ['polyline', { points: '2 17 12 22 22 17' }],
  ],
  chart: [
    ['path', { d: 'M3 3v18h18' }],
    ['rect', { x: '7', y: '10', width: '3', height: '7' }],
    ['rect', { x: '12', y: '6', width: '3', height: '11' }],
    ['rect', { x: '17', y: '13', width: '3', height: '4' }],
  ],
  more: [
    ['circle', { cx: '5', cy: '12', r: '1' }],
    ['circle', { cx: '12', cy: '12', r: '1' }],
    ['circle', { cx: '19', cy: '12', r: '1' }],
  ],
  close: [['path', { d: 'm6 6 12 12M18 6 6 18' }]],
};

export function NavigationIcon({ name, size = 20 }) {
  const shapes = iconShapes[name] || iconShapes.home;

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
