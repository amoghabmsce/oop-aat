import mongoose from 'mongoose';

const knowledgeEntrySchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    triggers: {
      type: [String],
      default: [],
      validate: [
        (val) => Array.isArray(val) && val.length <= 10,
        'Up to 10 triggers allowed per entry',
      ],
    },
    answer: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    category: {
      type: String,
      trim: true,
      maxlength: 40,
      default: 'general',
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const featuredItemSchema = new mongoose.Schema(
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
    label: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
  },
  { _id: false }
);

const copilotAgentConfigSchema = new mongoose.Schema(
  {
    version: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      required: true,
    },
    persona: {
      type: String,
      trim: true,
      maxlength: 800,
      default:
        'Friendly, concise Campus Connect guide who helps students navigate the platform, find teammates, share skills, and brainstorm campus project ideas.',
    },
    knowledgeEntries: {
      type: [knowledgeEntrySchema],
      default: [],
      validate: [
        (val) => Array.isArray(val) && val.length <= 50,
        'Maximum 50 knowledge entries allowed',
      ],
    },
    starterChips: {
      type: [String],
      default: [],
      validate: [
        (val) => Array.isArray(val) && val.length <= 12,
        'Maximum 12 starter chips allowed',
      ],
    },
    trendingTopics: {
      type: [String],
      default: [],
      validate: [
        (val) => Array.isArray(val) && val.length <= 10,
        'Maximum 10 trending topics allowed',
      ],
    },
    featured: {
      type: [featuredItemSchema],
      default: [],
      validate: [
        (val) => Array.isArray(val) && val.length <= 10,
        'Maximum 10 featured items allowed',
      ],
    },
    suggestionWeights: {
      skillMatch: { type: Number, default: 4, min: 0, max: 20 },
      teamMatch: { type: Number, default: 3, min: 0, max: 20 },
      deptMatch: { type: Number, default: 1, min: 0, max: 20 },
      recency: { type: Number, default: 3, min: 0, max: 20 },
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Enforce at most one published config version at a time
copilotAgentConfigSchema.index(
  { status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'published' },
  }
);

const CopilotAgentConfig = mongoose.model('CopilotAgentConfig', copilotAgentConfigSchema);
export default CopilotAgentConfig;
