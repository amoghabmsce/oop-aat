import mongoose from 'mongoose';

const copilotUsageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    dateKey: {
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
    timestamps: true,
  }
);

copilotUsageSchema.index({ userId: 1, dateKey: 1 }, { unique: true });
copilotUsageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const CopilotUsage = mongoose.model('CopilotUsage', copilotUsageSchema);
export default CopilotUsage;
