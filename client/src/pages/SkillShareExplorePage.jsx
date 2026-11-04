import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import SkillTabs from '../features/skillshare/components/SkillTabs.jsx';
import CategoryChips from '../features/skillshare/components/CategoryChips.jsx';
import TeachingLearningSwitch from '../features/skillshare/components/TeachingLearningSwitch.jsx';
import SkillCard from '../features/skillshare/components/SkillCard.jsx';
import SkillSkeleton from '../features/skillshare/components/SkillSkeleton.jsx';
import RequestModal from '../features/skillshare/components/RequestModal.jsx';
import InlineAlert from '../components/InlineAlert.jsx';
import Toast from '../components/Toast.jsx';
import { useSkillPosts } from '../features/skillshare/hooks.js';
import { getErrorMessage } from '../features/skillshare/constants.js';
import '../styles/skillshare.css';

export default function SkillShareExplorePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [type, setType] = useState('teach');

  const [requestTargetPost, setRequestTargetPost] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const { posts, limitReached, loading, error, refetch } = useSkillPosts({
    q: searchQuery,
    category,
    type,
  });

  useEffect(() => {
    document.title = 'Skill Share | Campus Connect';
  }, []);

  const handleRequestSuccess = () => {
    setToastMessage('Request sent');
    refetch();
  };

  const hasFiltersApplied = searchQuery.trim() !== '' || category !== 'All';

  const handleClearFilters = () => {
    setSearchQuery('');
    setCategory('All');
  };

  return (
    <div className="skill-page-container">
      {/* 1. Header with page title and "Share a skill" button */}
      <div className="skill-page-header">
        <h1 className="skill-page-title">Skill Share</h1>
        <Link to="/skills/new" className="skill-btn skill-btn--primary">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            aria-hidden="true"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Share a skill
        </Link>
      </div>

      {/* 2. Tabs as links: Explore | My Skill Share */}
      <SkillTabs />

      {/* 3. SearchBar */}
      <div className="skill-search-bar">
        <label htmlFor="skill-search-input" className="skill-sr-only">
          Search skills
        </label>
        <span className="skill-search-icon" aria-hidden="true">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </span>
        <input
          id="skill-search-input"
          type="search"
          className="skill-search-input"
          placeholder="Search skills, e.g. Python, Figma, React"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button
            type="button"
            className="skill-search-clear"
            aria-label="Clear search text"
            onClick={() => setSearchQuery('')}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>

      {/* 4. CategoryChips */}
      <CategoryChips selected={category} onSelect={setCategory} />

      {/* 5. Teaching | Learning switch */}
      <div className="skill-switch-container">
        <TeachingLearningSwitch value={type} onChange={setType} />
      </div>

      {/* 6. List of SkillCards / States */}
      {loading ? (
        <SkillSkeleton count={3} />
      ) : error ? (
        <div className="skill-error-container">
          <InlineAlert
            variant="error"
            message={getErrorMessage(error)}
            action={{ label: 'Retry', onClick: refetch }}
          />
        </div>
      ) : posts.length === 0 ? (
        <div className="skill-empty-card" role="status">
          <div className="skill-empty-icon" aria-hidden="true">
            <svg
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
          </div>
          {hasFiltersApplied ? (
            <>
              <p className="skill-empty-text">No skills match your search.</p>
              <button
                type="button"
                className="skill-btn skill-btn--secondary"
                onClick={handleClearFilters}
              >
                Clear filters
              </button>
            </>
          ) : (
            <>
              <p className="skill-empty-text">
                No skills posted yet. Be the first to share one.
              </p>
              <Link to="/skills/new" className="skill-btn skill-btn--primary">
                Share a skill
              </Link>
            </>
          )}
        </div>
      ) : (
        <div className="skill-card-grid">
          {posts.map((post) => (
            <SkillCard
              key={post.id}
              post={post}
              limitReached={limitReached}
              onRequestClick={(p) => setRequestTargetPost(p)}
            />
          ))}
        </div>
      )}

      {/* Modals & Toast */}
      {requestTargetPost && (
        <RequestModal
          open={Boolean(requestTargetPost)}
          post={requestTargetPost}
          onClose={() => setRequestTargetPost(null)}
          onSuccess={handleRequestSuccess}
        />
      )}

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage('')} />
      )}
    </div>
  );
}
