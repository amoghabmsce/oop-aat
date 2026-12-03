import mongoose from 'mongoose';

export const SKILL_CATEGORIES = [
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Academics',
  'Career',
  'Sports',
  'Other',
];

const skillPostSchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'authorId is required'],
      index: true,
    },
    type: {
      type: String,
      enum: {
        values: ['teach', 'learn'],
        message: 'Type must be teach or learn',
      },
      required: [true, 'type is required'],
    },
    title: {
      type: String,
      required: [true, 'title is required'],
      trim: true,
      maxlength: [80, 'Title cannot exceed 80 characters'],
    },
    titleLower: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      required: [true, 'category is required'],
      enum: {
        values: SKILL_CATEGORIES,
        message: 'Invalid category',
      },
      index: true,
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: function (tags) {
          if (!Array.isArray(tags)) return false;
          if (tags.length > 5) return false;
          return tags.every(
            (tag) => typeof tag === 'string' && tag.trim().length > 0 && tag.trim().length <= 24
          );
        },
        message: 'Up to 5 tags, each at most 24 characters',
      },
    },
    description: {
      type: String,
      required: [true, 'description is required'],
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    availability: {
      type: String,
      trim: true,
      maxlength: [100, 'Availability cannot exceed 100 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['open', 'closed'],
        message: 'Status must be open or closed',
      },
      default: 'open',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for explore list ordering: open first, newest first
skillPostSchema.index({ status: 1, createdAt: -1 });
skillPostSchema.index({ authorId: 1, createdAt: -1 });
skillPostSchema.index({ titleLower: 1, status: 1, createdAt: -1 });

// Helper to sanitize tags and sync titleLower
skillPostSchema.pre('validate', function (next) {
  this.titleLower = String(this.title || '').trim().toLowerCase();
  if (Array.isArray(this.tags)) {
    const seen = new Set();
    const clean = [];
    for (const t of this.tags) {
      if (typeof t === 'string') {
        const trimmed = t.trim();
        const lower = trimmed.toLowerCase();
        if (trimmed.length > 0 && !seen.has(lower)) {
          seen.add(lower);
          clean.push(trimmed);
        }
      }
    }
    this.tags = clean;
  }
  next();
});

const SkillPost = mongoose.model('SkillPost', skillPostSchema);
export default SkillPost;

