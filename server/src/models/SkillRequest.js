import mongoose from 'mongoose';

const skillRequestSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SkillPost',
      default: null,
      index: true,
    },
    postTitle: {
      type: String,
      required: [true, 'postTitle snapshot is required'],
      trim: true,
      maxlength: [80, 'Post title cannot exceed 80 characters'],
    },
    fromId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'fromId is required'],
      index: true,
    },
    toId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'toId is required'],
      index: true,
    },
    message: {
      type: String,
      trim: true,
      maxlength: [100, 'Message cannot exceed 100 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'confirmed', 'declined', 'cancelled'],
        message: 'Status must be pending, confirmed, declined, or cancelled',
      },
      default: 'pending',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes
skillRequestSchema.index({ postId: 1, fromId: 1 }, { sparse: true });
skillRequestSchema.index({ fromId: 1, status: 1 });
skillRequestSchema.index({ toId: 1, status: 1 });

const SkillRequest = mongoose.model('SkillRequest', skillRequestSchema);
export default SkillRequest;

