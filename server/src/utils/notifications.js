/**
 * Notification logger for development environments.
 * No notifications table per specification.
 */
export function notify(event) {
  if (process.env.NODE_ENV !== 'production') {
    const timestamp = new Date().toISOString();
    console.log(`[Notification ${timestamp}] ${event.type}:`, {
      postId: event.postId,
      userId: event.userId,
      actorId: event.actorId,
      metadata: event.metadata,
    });
  }
}

