import React from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import ProfileEditPage from './pages/ProfileEditPage.jsx';
import ChooseIdPage from './pages/ChooseIdPage.jsx';
import SkillShareExplorePage from './pages/SkillShareExplorePage.jsx';
import SkillShareNewPage from './pages/SkillShareNewPage.jsx';
import SkillShareDetailPage from './pages/SkillShareDetailPage.jsx';
import SkillShareMinePage from './pages/SkillShareMinePage.jsx';
import FindTeammatesListPage from './pages/FindTeammatesListPage.jsx';
import FindTeammatesNewPage from './pages/FindTeammatesNewPage.jsx';
import FindTeammatesDetailPage from './pages/FindTeammatesDetailPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import LegalPage from './pages/LegalPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import SessionsPage from './pages/SessionsPage.jsx';
import NotificationsPage from './pages/NotificationsPage.jsx';
import SearchResultsPage from './pages/SearchResultsPage.jsx';
import CopilotHistoryPage from './pages/CopilotHistoryPage.jsx';

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage defaultMode="login" /> },
  { path: '/register', element: <LoginPage defaultMode="register" /> },
  { path: '/terms', element: <LegalPage /> },
  { path: '/privacy', element: <LegalPage /> },
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        index: true,
        element: (
          <ProtectedRoute>
            <HomePage />
          </ProtectedRoute>
        ),
      },
      { path: 'about', element: <AboutPage /> },
      { path: 'terms', element: <LegalPage /> },
      { path: 'privacy', element: <LegalPage /> },
      {
        path: 'skills',
        element: (
          <ProtectedRoute>
            <SkillShareExplorePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'skills/new',
        element: (
          <ProtectedRoute>
            <SkillShareNewPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'skills/mine',
        element: (
          <ProtectedRoute>
            <SkillShareMinePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'skills/:id',
        element: (
          <ProtectedRoute>
            <SkillShareDetailPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'find-teammates',
        element: (
          <ProtectedRoute>
            <FindTeammatesListPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'find-teammates/new',
        element: (
          <ProtectedRoute>
            <FindTeammatesNewPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'find-teammates/:id',
        element: (
          <ProtectedRoute>
            <FindTeammatesDetailPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'hackathon',
        element: (
          <ProtectedRoute>
            <FindTeammatesListPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'sessions',
        element: (
          <ProtectedRoute>
            <SessionsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'notifications',
        element: (
          <ProtectedRoute>
            <NotificationsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'search',
        element: (
          <ProtectedRoute>
            <SearchResultsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'copilot/history',
        element: (
          <ProtectedRoute>
            <CopilotHistoryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile/edit',
        element: (
          <ProtectedRoute>
            <ProfileEditPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile',
        element: (
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile/:userId',
        element: (
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'u/:username',
        element: (
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin',
        element: (
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
  {
    path: '/choose-id',
    element: (
      <ProtectedRoute>
        <ChooseIdPage />
      </ProtectedRoute>
    ),
  },
]);

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
