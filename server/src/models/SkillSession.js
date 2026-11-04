import mongoose from 'mongoose';

const skillSessionSchema = new mongoose.Schema(
  {
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SkillRequest',
      required: [true, 'requestId is required'],
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'title is required'],
      trim: true,
      maxlength: [60, 'Title cannot exceed 60 characters'],
    },
    startAt: {
      type: Date,
      required: [true, 'startAt is required'],
      index: true,
    },
    endAt: {
      type: Date,
      required: [true, 'endAt is required'],
      index: true,
    },
    place: {
      type: String,
      required: [true, 'place is required'],
      trim: true,
      maxlength: [80, 'Place cannot exceed 80 characters'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [200, 'Notes cannot exceed 200 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['upcoming', 'cancelled'],
        message: 'Status must be upcoming or cancelled',
      },
      default: 'upcoming',
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'createdBy is required'],
    },
  },
  {
    timestamps: true,
  }
);

// Derived virtual "completed" (true if start/end passed and not cancelled)
skillSessionSchema.virtual('completed').get(function () {
  if (this.status === 'cancelled') return false;
  return new Date() > this.endAt;
});

skillSessionSchema.set('toJSON', { virtuals: true });
skillSessionSchema.set('toObject', { virtuals: true });

const SkillSession = mongoose.model('SkillSession', skillSessionSchema);
export default SkillSession;

