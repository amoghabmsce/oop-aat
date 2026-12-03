import mongoose from 'mongoose';

const suggestionDismissalSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    dismissed_user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

suggestionDismissalSchema.index(
  { user_id: 1, dismissed_user_id: 1 },
  { unique: true }
);
suggestionDismissalSchema.index(
  { created_at: 1 },
  { expireAfterSeconds: 90 * 24 * 60 * 60 }
);

const SuggestionDismissal = mongoose.model(
  'SuggestionDismissal',
  suggestionDismissalSchema
);

export default SuggestionDismissal;

