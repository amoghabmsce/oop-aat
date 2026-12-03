import mongoose from 'mongoose';
import { getAgentDb } from '../../config/agentDb.js';

const agentConfigVersionSchema = new mongoose.Schema(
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
        'Friendly, concise Campus Connect assistant helping students navigate the platform, find teammates and skills, update their profile, and brainstorm campus collaboration ideas.',
    },
    taskAndScope: {
      type: String,
      trim: true,
      maxlength: 1200,
      default:
        'Help students with Campus Connect (Home, Find Teammates, Skill Share, Sessions, Profile) and campus community ideas. Refuse unrelated topics politely without lecturing.',
    },
    answerStyleRules: {
      type: String,
      trim: true,
      maxlength: 800,
      default:
        'Use plain text only, stay concise (under 600 characters), never invent users or posts, and mark held features as coming soon.',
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
    collection: 'agent_config_versions',
    timestamps: true,
  }
);

agentConfigVersionSchema.index(
  { status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'published' },
  }
);
agentConfigVersionSchema.index({ status: 1, version: -1 });

const AgentConfigVersion = getAgentDb().model(
  'AgentConfigVersion',
  agentConfigVersionSchema
);

export default AgentConfigVersion;
