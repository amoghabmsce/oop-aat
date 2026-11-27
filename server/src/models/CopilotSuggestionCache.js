import mongoose from 'mongoose';

const copilotSuggestionCacheSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    items: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

copilotSuggestionCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const CopilotSuggestionCache = mongoose.model(
  'CopilotSuggestionCache',
  copilotSuggestionCacheSchema
);
export default CopilotSuggestionCache;
