import mongoose from 'mongoose';

const copilotConversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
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
      index: true,
    },
    messageCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

copilotConversationSchema.index({ userId: 1, pinned: -1, lastMessageAt: -1, _id: -1 });

const CopilotConversation = mongoose.model('CopilotConversation', copilotConversationSchema);
export default CopilotConversation;
