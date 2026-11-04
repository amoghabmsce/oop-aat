import React from 'react';
import Avatar from './Avatar.jsx';

export default function PostCard({ post, currentUserId, isAdmin, onDelete, onError }) {
  const author = post.author?.name || 'Campus member';
  const canDelete =
    Boolean(currentUserId) &&
    (isAdmin || String(post.author?.id) === String(currentUserId));
  const createdAt = new Date(post.createdAt);
  const postedAt = Number.isFinite(createdAt.getTime()) ? createdAt.toLocaleString() : '';

  return (
    <article className="home-post-card">
      <header className="home-post-author">
        <Avatar src={post.author?.avatarUrl} name={author} className="home-post-avatar" />
        <div>
          <strong>{author}</strong>
          <span>{[post.author?.department, postedAt].filter(Boolean).join(' · ')}</span>
        </div>
        <span className="home-post-type">
          {post.type === 'skill_share' ? 'Skill share' : 'Team request'}
        </span>
        {canDelete && (
          <button
            className="home-post-delete"
            type="button"
            aria-label={`Delete ${post.type === 'skill_share' ? 'skill share' : 'team request'} by ${author}`}
            onClick={async () => {
              try {
                await onDelete(post.id);
              } catch (deleteError) {
                onError(deleteError);
              }
            }}
          >
            Delete
          </button>
        )}
      </header>
      <p>{post.description}</p>
      {Array.isArray(post.tags) && post.tags.length > 0 && (
        <ul className="home-post-tags" aria-label="Post tags">
          {post.tags.slice(0, 3).map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
          {post.tags.length > 3 && <li>+{post.tags.length - 3}</li>}
        </ul>
      )}
    </article>
  );
}
