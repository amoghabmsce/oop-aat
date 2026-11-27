import mongoose from 'mongoose';

const copilotMessageItemSchema = new mongoose.Schema(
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

const copilotMessageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CopilotConversation',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    items: {
      type: [copilotMessageItemSchema],
      default: [],
    },
    refineChips: {
      type: [String],
      default: [],
    },
    type: {
      type: String,
      enum: ['normal', 'refusal', 'fallback', 'cooldown'],
      default: 'normal',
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

copilotMessageSchema.index({ conversationId: 1, createdAt: 1 });

const CopilotMessage = mongoose.model('CopilotMessage', copilotMessageSchema);
export default CopilotMessage;
