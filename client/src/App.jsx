import React from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { ActingAsProvider } from './context/ActingAsContext.jsx';
import Layout from './components/Layout.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import StudentsPage from './pages/StudentsPage.jsx';
import SkillSharePage from './pages/SkillSharePage.jsx';
import SkillPostDetailPage from './pages/SkillPostDetailPage.jsx';
import SkillRequestsPage from './pages/SkillRequestsPage.jsx';
import SessionsPage from './pages/SessionsPage.jsx';
import TeamsPage from './pages/TeamsPage.jsx';
import TeamDetailPage from './pages/TeamDetailPage.jsx';
import LookupsPage from './pages/LookupsPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'students', element: <StudentsPage /> },
      { path: 'skill-share', element: <SkillSharePage /> },
      { path: 'skill-share/:id', element: <SkillPostDetailPage /> },
      { path: 'skill-requests', element: <SkillRequestsPage /> },
      { path: 'sessions', element: <SessionsPage /> },
      { path: 'teams', element: <TeamsPage /> },
      { path: 'teams/:id', element: <TeamDetailPage /> },
      { path: 'lookups', element: <LookupsPage /> },
      { path: 'analytics', element: <AnalyticsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export default function App() {
  return (
    <ActingAsProvider>
      <RouterProvider router={router} />
    </ActingAsProvider>
  );
}
