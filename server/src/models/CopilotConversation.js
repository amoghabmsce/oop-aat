import mongoose from 'mongoose';

const copilotConversationSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    pinned: {
      type: Boolean,
      default: false,
    },
    category: {
      type: String,
      enum: ['general', 'team', 'tutoring', 'people'],
      default: 'general',
    },
    messageCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'copilot_conversations',
    timestamps: true,
  }
);

copilotConversationSchema.index({ ownerId: 1, pinned: -1, updatedAt: -1, _id: -1 });
copilotConversationSchema.index({ ownerId: 1, lastMessageAt: -1 });
copilotConversationSchema.index({ title: 'text' });

const CopilotConversation = mongoose.model(
  'CopilotConversation',
  copilotConversationSchema
);
export default CopilotConversation;
