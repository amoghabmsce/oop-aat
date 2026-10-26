import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import SkillSharePage from './pages/SkillSharePage.jsx';
import HackathonFinderPage from './pages/HackathonFinderPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="skills" element={<SkillSharePage />} />
          <Route path="hackathon" element={<HackathonFinderPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="login" element={<LoginPage />} />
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
  );
}
