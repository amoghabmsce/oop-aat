/**
 * Returns the canonical profile route for a person.
 * Prefers `/u/:username` when a Campus Connect ID is present, falling back to `/profile/:id`.
 */
export function profilePath(user) {
  if (!user) return '/profile';
  const username = typeof user.username === 'string' ? user.username.trim().toLowerCase() : '';
  if (username) {
    return `/u/${encodeURIComponent(username)}`;
  }
  const id = user.id || user._id;
  if (id) {
    return `/profile/${encodeURIComponent(String(id))}`;
  }
  return '/profile';
}
