import React from 'react';
import { Link } from 'react-router-dom';

export default function UpcomingSessions({ onNotify }) {
  return (
    <>
      <section className="side-card sessions-card" id="calendar">
        <div className="side-heading">
          <div>
            <span className="eyebrow">Your calendar</span>
            <h2>Upcoming sessions</h2>
          </div>
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M16 3v4M8 3v4M3 10h18" />
          </svg>
        </div>

        <div className="session-list">
          <button
            type="button"
            onClick={() => onNotify && onNotify('Opening Intro to Figma Components')}
          >
            <span className="date-tile">
              <strong>28</strong>
              <small>Oct</small>
            </span>
            <span>
              <strong>Intro to Figma Components</strong>
              <small>with Elena Rostova</small>
            </span>
            <time>4:00 PM</time>
          </button>

          <button
            type="button"
            onClick={() => onNotify && onNotify('Opening Guitar Fingerpicking Basics')}
          >
            <span className="date-tile amber">
              <strong>29</strong>
              <small>Oct</small>
            </span>
            <span>
              <strong>Guitar Fingerpicking Basics</strong>
              <small>with Arjun Mehta</small>
            </span>
            <time className="tomorrow">2:30 PM</time>
          </button>
        </div>

        <Link className="side-link" to="/skills">
          View full calendar <span>→</span>
        </Link>
      </section>

      <section className="quick-card">
        <span>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="7" width="18" height="13" rx="2" />
            <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" />
          </svg>
        </span>
        <div>
          <p>Complete your profile</p>
          <strong>Stand out to the right teammates.</strong>
        </div>
        <Link to="/profile">
          <button type="button">Update</button>
        </Link>
      </section>
    </>
  );
}

