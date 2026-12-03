import mongoose from 'mongoose';

const copilotSuggestionDismissalSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    itemKind: {
      type: String,
      enum: ['skill_post', 'team_post', 'person'],
      required: true,
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'copilot_suggestion_dismissals',
    timestamps: false,
  }
);

copilotSuggestionDismissalSchema.index(
  { ownerId: 1, itemKind: 1, itemId: 1 },
  { unique: true }
);
copilotSuggestionDismissalSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 90 * 24 * 60 * 60 }
);

const CopilotSuggestionDismissal = mongoose.model(
  'CopilotSuggestionDismissal',
  copilotSuggestionDismissalSchema
);
export default CopilotSuggestionDismissal;
