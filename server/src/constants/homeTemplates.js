/**
 * Plain-text templates for feed recommendations, suggestions, and notifications.
 * Max length for feed reasons is 60 characters.
 */

export const REASON_TEMPLATES = {
  SKILL_MATCH: (skills) => {
    const list = skills.slice(0, 2).join(', ');
    const text = `Matches ${list}`;
    return text.length > 60 ? text.slice(0, 57) + '...' : text;
  },
  TEACH_MATCH: (tag) => {
    const text = `Teaches ${tag}, which you want to learn`;
    return text.length > 60 ? text.slice(0, 57) + '...' : text;
  },
  LEARN_MATCH: (tag) => {
    const text = `Wants to learn ${tag}, which you teach`;
    return text.length > 60 ? text.slice(0, 57) + '...' : text;
  },
  ENDING_SOON: (days) => {
    if (days <= 0) return 'Applications close today';
    if (days === 1) return 'Applications close tomorrow';
    return `Applications close in ${days} days`;
  },
  SAME_DEPARTMENT: 'From your department',
  SUGGESTION_TEACHES_YOU_WANT: (skill) => `Teaches ${skill}, which you want to learn`,
  SUGGESTION_WANTS_YOU_TEACH: (skill) => `Wants to learn ${skill}, which you teach`,
  SUGGESTION_SHARES_SKILLS: (skills) => `Shares ${skills.slice(0, 2).join(', ')}`,
  SUGGESTION_SAME_DEPT: 'From your department',
};

export const NOTIFICATION_TEMPLATES = {
  join_request_received: ({ actorName, postTitle }) =>
    `${actorName || 'Someone'} requested to join ${postTitle || 'your team'}`,
  join_request_accepted: ({ postTitle }) =>
    `You were accepted into ${postTitle || 'the team'}`,
  join_request_declined: ({ postTitle }) =>
    `Your request to join ${postTitle || 'the team'} was declined`,
  member_left: ({ actorName, postTitle }) =>
    `${actorName || 'A member'} left ${postTitle || 'the team'}`,
  member_removed: ({ postTitle }) => `You were removed from ${postTitle || 'the team'}`,
  team_full: ({ postTitle }) => `Your team ${postTitle || 'post'} is now full`,
  team_full: ({ postTitle }) =>
    `Your team ${postTitle || 'post'} is now full`,
  post_deleted: ({ postTitle }) =>
    `The team post for ${postTitle || 'a team you joined'} was deleted`,
  request_received: ({ actorName, postTitle }) =>
    `${actorName || 'Someone'} sent a skill connection request for ${postTitle || 'your post'}`,
  request_confirmed: ({ actorName, postTitle }) =>
    `${actorName || 'A peer'} confirmed your skill connection for ${postTitle || 'your request'}`,
  request_declined: ({ actorName, postTitle }) =>
    `${actorName || 'A peer'} declined your skill connection request`,
  request_cancelled: ({ actorName, postTitle }) =>
    `${actorName || 'A peer'} cancelled their skill request for ${postTitle || 'your post'}`,
  session_set_up: ({ actorName, sessionTitle }) =>
    `${actorName || 'A peer'} scheduled a session: ${sessionTitle || 'Skill session'}`,
  session_cancelled: ({ actorName, sessionTitle }) =>
    `${actorName || 'A peer'} cancelled the session: ${sessionTitle || 'Skill session'}`,
  connection_cancelled: ({ actorName }) =>
    `${actorName || 'A peer'} cancelled your skill connection`,
  session_reminder_24h: ({ sessionTitle, startTime }) =>
    `Upcoming session tomorrow: ${sessionTitle || 'Skill session'}`,
  session_reminder_1h: ({ sessionTitle, startTime }) =>
    `Upcoming session in 1 hour: ${sessionTitle || 'Skill session'}`,
};
