import mongoose from 'mongoose';

const oauthAttemptSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    bootId: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
    consumedAt: {
      type: Date,
      default: null,
    },
  },
  { versionKey: false }
);

const OAuthAttempt = mongoose.model('OAuthAttempt', oauthAttemptSchema);
export default OAuthAttempt;
