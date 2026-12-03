import mongoose from 'mongoose';

const roleItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 24,
    },
    skills: {
      type: [String],
      default: [],
      validate: [
        (val) => Array.isArray(val) && val.length <= 5,
        'Cannot specify more than 5 skills per role',
      ],
    },
  },
  { _id: false }
);

function isNotDraft() {
  return this.status !== 'draft';
}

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
      required: [isNotDraft, 'Event name is required'],
      trim: true,
      default: '',
      maxlength: 80,
    },
    eventNameLower: {
      type: String,
      default: '',
    },
    event_date: {
      type: String,
      required: [isNotDraft, 'Event date is required'],
      default: '',
      validate: {
        validator: function (v) {
          if (this.status === 'draft' && !v) return true;
          return /^\d{4}-\d{2}-\d{2}$/.test(v);
        },
        message: 'Event date must be in YYYY-MM-DD format',
      },
    },
    event_location: {
      type: String,
      required: [isNotDraft, 'Event location is required'],
      trim: true,
      default: '',
      maxlength: 80,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      default: 'Untitled Draft',
      maxlength: 80,
    },
    titleLower: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      required: [isNotDraft, 'Description is required'],
      trim: true,
      default: '',
      maxlength: 500,
    },
    category: {
      type: String,
      enum: ['project', 'hackathon', 'competition', 'study_group'],
      default: 'project',
      required: true,
    },
    tagline: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },
    progress_so_far: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    next_milestone: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    event_mode: {
      type: String,
      enum: ['campus', 'online', 'hybrid'],
      default: 'campus',
      required: true,
    },
    event_mode_note: {
      type: String,
      trim: true,
      default: '',
      maxlength: 60,
    },
    prize_pool: {
      type: String,
      trim: true,
      default: '',
      maxlength: 40,
    },
    perks_note: {
      type: String,
      trim: true,
      default: '',
      maxlength: 200,
    },
    project_link: {
      type: String,
      trim: true,
      default: '',
      match: [/^(https?:\/\/.+)?$/, 'Project link must be a valid http or https URL'],
    },
    host_role: {
      type: String,
      trim: true,
      default: '',
      maxlength: 24,
    },
    roles: {
      type: [roleItemSchema],
      default: [],
      validate: [
        (val) => Array.isArray(val) && val.length <= 5,
        'Cannot specify more than 5 roles',
      ],
    },
    skills: {
      type: [String],
      default: [],
      validate: [
        function (val) {
          if (this.status === 'draft') return !val || val.length <= 10;
          return Array.isArray(val) && val.length >= 1 && val.length <= 10;
        },
        'Must specify between 1 and 10 skills',
      ],
    },
    team_size: {
      type: Number,
      required: true,
      default: 4,
      min: 2,
      max: 10,
    },
    apply_by: {
      type: String,
      required: [isNotDraft, 'Apply-by date is required'],
      default: '',
      validate: {
        validator: function (v) {
          if (this.status === 'draft' && !v) return true;
          return /^\d{4}-\d{2}-\d{2}$/.test(v);
        },
        message: 'Apply-by date must be in YYYY-MM-DD format',
      },
    },
    status: {
      type: String,
      enum: ['open', 'closed', 'draft'],
      default: 'open',
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

teamPostSchema.pre('validate', function (next) {
  this.titleLower = String(this.title || '').trim().toLowerCase();
  this.eventNameLower = String(this.event_name || '').trim().toLowerCase();
  if (Array.isArray(this.roles)) {
    this.roles = this.roles.map((r) => {
      if (typeof r === 'string') {
        return { name: r.slice(0, 24), skills: [] };
      }
      return r;
    });
  }
  next();
});

teamPostSchema.index({ status: 1, created_at: -1 });
teamPostSchema.index({ host_id: 1, created_at: -1 });
teamPostSchema.index({ category: 1, created_at: -1 });
teamPostSchema.index({ titleLower: 1 });
teamPostSchema.index({ eventNameLower: 1 });

const TeamPost = mongoose.model('TeamPost', teamPostSchema);
export default TeamPost;
