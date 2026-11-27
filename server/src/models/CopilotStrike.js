import mongoose from 'mongoose';

const strikeEventSchema = new mongoose.Schema(
  {
    timestamp: {
      type: Date,
      default: Date.now,
    },
    category: {
      type: String,
      enum: ['out_of_scope', 'probe'],
      required: true,
    },
    truncatedMessage: {
      type: String,
      maxlength: 120,
      default: '',
    },
  },
  { _id: false }
);

const copilotStrikeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    count: {
      type: Number,
      default: 0,
      min: 0,
    },
    windowStart: {
      type: Date,
      default: Date.now,
    },
    lockedUntil: {
      type: Date,
      default: null,
    },
    lockoutCount24h: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastLockoutAt: {
      type: Date,
      default: null,
    },
    events: {
      type: [strikeEventSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const CopilotStrike = mongoose.model('CopilotStrike', copilotStrikeSchema);
export default CopilotStrike;
