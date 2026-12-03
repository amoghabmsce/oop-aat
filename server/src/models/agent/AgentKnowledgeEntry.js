import mongoose from 'mongoose';
import { getAgentDb } from '../../config/agentDb.js';

const agentKnowledgeEntrySchema = new mongoose.Schema(
  {
    version: {
      type: Number,
      required: true,
      min: 1,
    },
    entryId: {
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
  {
    collection: 'agent_knowledge_entries',
    timestamps: true,
  }
);

agentKnowledgeEntrySchema.index({ version: 1, entryId: 1 }, { unique: true });
agentKnowledgeEntrySchema.index({ version: 1, enabled: 1, order: 1 });

const AgentKnowledgeEntry = getAgentDb().model(
  'AgentKnowledgeEntry',
  agentKnowledgeEntrySchema
);

export default AgentKnowledgeEntry;
