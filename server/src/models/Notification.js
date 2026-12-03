import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      required: true,
    },
    priority: {
      type: String,
      enum: ['important', 'normal'],
      default: 'normal',
    },
    tone: {
      type: String,
      enum: ['action-needed', 'positive', 'negative', 'info'],
      default: 'info',
    },
    actor_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    ref_type: {
      type: String,
      required: true,
      enum: ['team_post', 'skill_post', 'skill_request', 'skill_session', 'profile'],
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
    minimize: true,
  }
);

notificationSchema.index({ user_id: 1, created_at: -1, _id: -1 });
notificationSchema.index({ user_id: 1, read_at: 1, created_at: -1 });
notificationSchema.index({ user_id: 1, priority: 1, read_at: 1, created_at: -1 });

// Partial unique index for deduplication key per user
notificationSchema.index(
  { user_id: 1, dedupe_key: 1 },
  {
    unique: true,
    partialFilterExpression: { dedupe_key: { $type: 'string' } },
  }
);

// Auto-expire notifications after 60 days
notificationSchema.index({ created_at: 1 }, { expireAfterSeconds: 60 * 24 * 60 * 60 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
