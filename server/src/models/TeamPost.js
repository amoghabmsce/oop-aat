import mongoose from 'mongoose';

const teamPostSchema = new mongoose.Schema(
  {
    host_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    event_name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    event_date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    event_location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    roles: {
      type: [String],
      default: [],
      validate: [
        (val) => Array.isArray(val) && val.length <= 5,
        'Cannot specify more than 5 roles',
      ],
    },
    skills: {
      type: [String],
      required: true,
      validate: [
        (val) => Array.isArray(val) && val.length >= 1 && val.length <= 10,
        'Must specify between 1 and 10 skills',
      ],
    },
    team_size: {
      type: Number,
      required: true,
      min: 2,
      max: 10,
    },
    apply_by: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    status: {
      type: String,
      enum: ['open', 'closed'],
      default: 'open',
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

teamPostSchema.index({ status: 1, created_at: -1 });
teamPostSchema.index({ host_id: 1, created_at: -1 });

const TeamPost = mongoose.model('TeamPost', teamPostSchema);
export default TeamPost;

