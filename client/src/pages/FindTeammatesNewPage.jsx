import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '../components/BackButton.jsx';
import TeamRequirementForm from '../features/teammates/components/TeamRequirementForm.jsx';
import '../styles/teammates.css';

export default function FindTeammatesNewPage() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Post a Team Requirement | Campus Connect';
  }, []);

  return (
    <div className="team-page-container">
      <div className="team-new-header-bar">
        <BackButton fallback="/find-teammates" label="Back to Opportunities" />
      </div>

      <header className="team-page-hero">
        <span className="team-category-badge">NEW REQUIREMENT</span>
        <h1 className="team-hero-title">Post a Team Requirement</h1>
        <p className="team-hero-subtitle">
          Publish your hackathon initiative, competition squad, or project collaboration to find motivated teammates across campus.
        </p>
      </header>

      <main className="team-form-card">
        <TeamRequirementForm
          onCancel={() => navigate('/find-teammates')}
          onSuccess={() => {}}
        />
      </main>
    </div>
  );
}
