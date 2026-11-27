import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
    },
    actor_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    ref_type: {
      type: String,
      required: true,
      enum: ['team_post', 'skill_post', 'skill_request', 'skill_session'],
    },
    ref_id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    dedupe_key: {
      type: String,
      default: null,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
    read_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: false,
  }
);

// Compound index for querying user's notifications sorted by creation date
notificationSchema.index({ user_id: 1, read_at: 1, created_at: -1 });

// Partial unique index for deduplication key per user
notificationSchema.index(
  { user_id: 1, dedupe_key: 1 },
  {
    unique: true,
    partialFilterExpression: { dedupe_key: { $type: 'string' } },
  }
);

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;

