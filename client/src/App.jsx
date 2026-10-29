import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import SkillSharePage from './pages/SkillSharePage.jsx';
import HackathonFinderPage from './pages/HackathonFinderPage.jsx';
import GoogleCallbackPage from './pages/GoogleCallbackPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage defaultMode="login" />} />
          <Route path="/register" element={<LoginPage defaultMode="register" />} />
          <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="skills" element={<SkillSharePage />} />
            <Route path="hackathon" element={<HackathonFinderPage />} />
            <Route
              path="profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="*"
              element={
                <div className="skeleton-card">
                  <h3>404 - Page Not Found</h3>
                  <p>The requested route does not exist.</p>
                </div>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
