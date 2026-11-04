import mongoose from 'mongoose';

const teamMemberSchema = new mongoose.Schema(
  {
    post_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TeamPost',
      required: true,
      index: true,
    },
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'member', 'declined'],
      required: true,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

teamMemberSchema.index({ post_id: 1, user_id: 1 }, { unique: true });
teamMemberSchema.index({ user_id: 1, status: 1 });

const TeamMember = mongoose.model('TeamMember', teamMemberSchema);
export default TeamMember;

