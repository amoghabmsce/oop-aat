import mongoose from 'mongoose';

const copilotUsageSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    day: {
      type: String,
      required: true,
    },
    chatCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    refreshCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    collection: 'copilot_usages',
    timestamps: true,
  }
);

copilotUsageSchema.index({ ownerId: 1, day: 1 }, { unique: true });
copilotUsageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const CopilotUsage = mongoose.model('CopilotUsage', copilotUsageSchema);
export default CopilotUsage;
