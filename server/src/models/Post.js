import mongoose from 'mongoose';

const postSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['team_request', 'skill_share'],
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

const Post = mongoose.model('Post', postSchema);
export default Post;
