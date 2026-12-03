import mongoose from 'mongoose';
import { getAgentDb } from '../../config/agentDb.js';

const agentAuditLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    action: {
      type: String,
      enum: ['seed', 'draft_save', 'publish', 'rollback'],
      required: true,
    },
    version: {
      type: Number,
      required: true,
      min: 1,
    },
    summary: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'agent_audit_log',
    timestamps: false,
  }
);

agentAuditLogSchema.index({ createdAt: -1 });
agentAuditLogSchema.index({ version: 1, createdAt: -1 });

const AgentAuditLog = getAgentDb().model('AgentAuditLog', agentAuditLogSchema);

export default AgentAuditLog;
