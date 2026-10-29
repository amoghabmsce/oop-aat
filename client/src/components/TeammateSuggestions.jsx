import React from 'react';
import { Link } from 'react-router-dom';

const defaultPeers = [
  {
    name: 'Ethan Wu',
    detail: 'Informatics Jr · React / Tailwind',
    image:
      'https://images.unsplash.com/photo-1583902449904-271aee9fcc50?auto=format&fit=crop&w=160&h=160&q=85',
  },
  {
    name: 'Sasha Kovalenko',
    detail: 'Data Science Soph · Python / PyTorch',
    image:
      'https://images.unsplash.com/photo-1679476819592-3e233227fd83?auto=format&fit=crop&w=160&h=160&q=85',
  },
];

export default function TeammateSuggestions({ connected = [], onToggleConnect }) {
  return (
    <section className="side-card" id="teammates">
      <div className="side-heading">
        <div>
          <span className="eyebrow">Suggested for you</span>
          <h2>Recommended teammates</h2>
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
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      </div>

      <div className="teammate-list">
        {defaultPeers.map((person) => {
          const isConnected = connected.includes(person.name);
          return (
            <div className="teammate" key={person.name}>
              <img src={person.image} alt={person.name} />
              <div>
                <strong>{person.name}</strong>
                <span>{person.detail}</span>
              </div>
              <button
                type="button"
                className={isConnected ? 'connected' : ''}
                aria-label={`${isConnected ? 'Remove' : 'Add'} ${person.name}`}
                onClick={() => onToggleConnect && onToggleConnect(person.name)}
              >
                {isConnected ? (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                ) : (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                )}
              </button>
            </div>
          );
        })}
      </div>

      <Link className="side-link" to="/skills">
        Browse all students <span>→</span>
      </Link>
    </section>
  );
}

