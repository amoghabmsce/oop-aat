import mongoose from 'mongoose';

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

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
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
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
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + TWENTY_FOUR_HOURS_MS),
    },
  },
  {
    collection: 'copilot_strikes',
    timestamps: true,
  }
);

copilotStrikeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const CopilotStrike = mongoose.model('CopilotStrike', copilotStrikeSchema);
export default CopilotStrike;
