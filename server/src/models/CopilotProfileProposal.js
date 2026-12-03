import mongoose from 'mongoose';

const copilotProfileProposalSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CopilotConversation',
      default: null,
    },
    before: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    after: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    profileUpdatedAt: {
      type: Date,
      default: null,
    },
    createdFrom: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'applied', 'cancelled', 'expired'],
      default: 'pending',
    },
  },
  {
    collection: 'copilot_proposals',
    timestamps: true,
    minimize: true,
  }
);

copilotProfileProposalSchema.index({ ownerId: 1, status: 1, expiresAt: 1 });
copilotProfileProposalSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

const CopilotProfileProposal = mongoose.model(
  'CopilotProfileProposal',
  copilotProfileProposalSchema
);
export default CopilotProfileProposal;
