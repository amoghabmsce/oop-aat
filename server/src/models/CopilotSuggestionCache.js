import mongoose from 'mongoose';

const copilotSuggestionCacheItemSchema = new mongoose.Schema(
  {
    kind: {
      type: String,
      enum: ['skill_post', 'team_post', 'person'],
      required: true,
    },
    id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
  },
  { _id: false }
);

const copilotSuggestionCacheSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    items: {
      type: [copilotSuggestionCacheItemSchema],
      default: [],
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    collection: 'copilot_suggestion_caches',
    timestamps: true,
    minimize: true,
  }
);

copilotSuggestionCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const CopilotSuggestionCache = mongoose.model(
  'CopilotSuggestionCache',
  copilotSuggestionCacheSchema
);
export default CopilotSuggestionCache;
