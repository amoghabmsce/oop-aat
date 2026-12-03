import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: function () {
        return !this.googleId;
      },
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Don't return password by default
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'suspended'],
        message: 'Status must be active or suspended',
      },
      default: 'active',
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    role: {
      type: String,
      enum: {
        values: ['student', 'faculty', 'admin'],
        message: 'Role must be student, faculty, or admin',
      },
      default: 'student',
    },
    department: {
      type: String,
      trim: true,
      default: '',
    },
    yearOfStudy: {
      type: String,
      enum: ['', '1st', '2nd', '3rd', '4th', 'Postgraduate'],
      default: '',
    },
    gradYear: {
      type: Number,
      default: null,
    },
    username: {
      type: String,
      lowercase: true,
      trim: true,
    },
    usernameChangedAt: {
      type: Date,
      default: null,
    },
    nameLower: {
      type: String,
      default: '',
    },
    pronouns: {
      type: String,
      enum: ['', 'she/her', 'he/him', 'they/them', 'Other', 'Prefer not to say'],
      default: '',
    },
    cover: {
      type: String,
      enum: ['atlas', 'garden', 'sky'],
      default: 'atlas',
    },
    headline: {
      type: String,
      maxlength: 80,
      default: '',
    },
    location: {
      type: String,
      maxlength: 60,
      default: '',
    },
    bio: {
      type: String,
      maxlength: [300, 'Bio cannot exceed 300 characters'],
      default: '',
    },
    interests: {
      type: [String],
      default: [],
    },
    skillsITeach: {
      type: [String],
      default: undefined,
    },
    skillsIWantToLearn: {
      type: [String],
      default: undefined,
    },
    availabilityStatus: {
      type: String,
      enum: ['', 'Open to collaborate', 'Looking for a team', 'Busy'],
      default: '',
    },
    avatarKey: {
      type: String,
      default: '',
      select: false,
    },
    skillsToShare: {
      type: [String],
      default: [],
    },
    skillsToLearn: {
      type: [String],
      default: [],
    },
    avatar: {
      type: String,
      default: '',
    },
    refreshToken: {
      type: String,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index(
  { username: 1 },
  {
    unique: true,
    partialFilterExpression: { username: { $type: 'string' } },
  }
);
userSchema.index({ nameLower: 1 });

userSchema.pre('save', function (next) {
  if (this.isModified('name') || !this.nameLower) {
    this.nameLower = String(this.name || '').trim().toLowerCase();
  }
  next();
});

// Hash password before saving if modified
userSchema.pre('save', async function (next) {
  if (!this.password || !this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare candidate password with stored hash
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Transform to JSON and strip private fields
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  delete obj.__v;
  return obj;
};

const User = mongoose.model('User', userSchema);
export default User;
