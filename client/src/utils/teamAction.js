/**
 * Single source of truth for what action a viewer can take on a TeamPost.
 * Used across FindTeammatesDetailPage, TeamCard, SearchResultsPage, and ProfilePostsSection.
 */
export function getTeamAction(post, viewer = null) {
  if (!post) {
    return { state: 'closed', canApply: false, label: 'Unavailable' };
  }

  const viewerId = viewer?.id || viewer?._id;
  const hostId = post.host?.id || post.host_id?._id || post.host_id;
  const isHost =
    post.viewerState === 'host' ||
    (viewerId && hostId && String(viewerId) === String(hostId));

  if (isHost) {
    return { state: 'host', canApply: false, label: "You're the team lead" };
  }

  if (post.viewerState === 'member') {
    return { state: 'member', canApply: false, label: "You're on this team" };
  }

  if (post.viewerState === 'pending') {
    return { state: 'pending', canApply: false, label: 'Application sent' };
  }

  if (post.viewerState === 'declined') {
    return { state: 'declined', canApply: false, label: 'Not selected' };
  }

  if (post.status === 'closed' || post.is_closed || post.isClosed) {
    return { state: 'closed', canApply: false, label: 'Closed' };
  }

  if (post.is_expired || post.isExpired || post.status === 'expired') {
    return { state: 'expired', canApply: false, label: 'Applications closed' };
  }

  const memberCount = post.member_count ?? post.memberCount ?? 1;
  const teamSize = post.team_size ?? post.teamSize ?? 4;
  if (post.is_full || post.isFull || post.status === 'full' || memberCount >= teamSize) {
    return { state: 'full', canApply: false, label: 'Team full' };
  }

  return { state: 'open', canApply: true, label: 'Apply to Team' };
}
