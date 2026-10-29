import React from 'react';

export default function ActivityFeed({ posts = [] }) {
  return (
    <section className="activity-section" id="activity">
      <div className="section-title">
        <div>
          <span className="eyebrow">Community</span>
          <h2>Campus activity feed</h2>
        </div>
        <span>{posts.length} {posts.length === 1 ? 'update' : 'updates'}</span>
      </div>

      <div className="post-list">
        {posts.map((post) => (
          <article className="post-card" key={post.id}>
            <div className="post-meta">
              <img
                src={
                  post.avatar ||
                  'https://images.unsplash.com/photo-1583902449904-271aee9fcc50?auto=format&fit=crop&w=160&h=160&q=85'
                }
                alt=""
              />
              <div>
                <strong>{post.author}</strong>
                <span>
                  {post.time} · {post.group}
                </span>
              </div>
              <span
                className={`post-type ${
                  post.type === 'Skill Share' ? 'skill' : ''
                }`}
              >
                {post.type}
              </span>
            </div>
            <h3>{post.title}</h3>
            <p>{post.body}</p>
            {post.tags && post.tags.length > 0 && (
              <div className="tag-row">
                {post.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            )}
          </article>
        ))}

        {posts.length === 0 && (
          <div className="empty-state">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <strong>No updates found</strong>
            <p>Try a different class, skill, or student name, or post a new bulletin above.</p>
          </div>
        )}
      </div>
    </section>
  );
}

