import mongoose from 'mongoose';
import { getAgentDb } from '../../config/agentDb.js';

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

const agentChipsAndTrendsSchema = new mongoose.Schema(
  {
    version: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
    },
    starterChips: {
      type: [String],
      default: [],
      validate: [
        (val) => Array.isArray(val) && val.length <= 12,
        'Up to 12 starter chips allowed',
      ],
    },
    trendingTopics: {
      type: [String],
      default: [],
      validate: [
        (val) => Array.isArray(val) && val.length <= 10,
        'Up to 10 trending topics allowed',
      ],
    },
    featured: {
      type: [featuredItemSchema],
      default: [],
      validate: [
        (val) => Array.isArray(val) && val.length <= 10,
        'Up to 10 featured items allowed',
      ],
    },
    suggestionWeights: {
      skillMatch: { type: Number, default: 4, min: 0, max: 20 },
      teamMatch: { type: Number, default: 3, min: 0, max: 20 },
      deptMatch: { type: Number, default: 1, min: 0, max: 20 },
      recency: { type: Number, default: 3, min: 0, max: 20 },
    },
  },
  {
    collection: 'agent_chips_and_trends',
    timestamps: true,
  }
);

const AgentChipsAndTrends = getAgentDb().model(
  'AgentChipsAndTrends',
  agentChipsAndTrendsSchema
);

export default AgentChipsAndTrends;
