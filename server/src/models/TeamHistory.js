import mongoose from 'mongoose';

/**
 * Compact per-user record of past teammates from formed teams.
 * Preserved even after the source TeamPost / TeamMember rows are deleted or purged.
 */
const teamHistorySchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    teammateIds: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TeamPost',
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    eventName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    eventDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'eventDate must be in YYYY-MM-DD format'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'team_history',
    timestamps: false,
    minimize: true,
  }
);

teamHistorySchema.index({ ownerId: 1, eventDate: -1, _id: -1 });
teamHistorySchema.index(
  { ownerId: 1, postId: 1 },
  {
    unique: true,
    partialFilterExpression: { postId: { $type: 'objectId' } },
  }
);

const TeamHistory = mongoose.model('TeamHistory', teamHistorySchema);
export default TeamHistory;
