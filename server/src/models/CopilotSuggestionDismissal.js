import mongoose from 'mongoose';

const copilotSuggestionDismissalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    kind: {
      type: String,
      enum: ['skill_post', 'team_post', 'person'],
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

copilotSuggestionDismissalSchema.index(
  { userId: 1, kind: 1, targetId: 1 },
  { unique: true }
);

const CopilotSuggestionDismissal = mongoose.model(
  'CopilotSuggestionDismissal',
  copilotSuggestionDismissalSchema
);
export default CopilotSuggestionDismissal;
