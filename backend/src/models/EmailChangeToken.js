import mongoose from "mongoose";

const emailChangeTokenSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    oldEmail: {
      type: String,
      required: true,
    },

    newEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },

    tokenVersion: {
      type: Number,
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

emailChangeTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const EmailChangeToken = mongoose.model(
  "EmailChangeToken",
  emailChangeTokenSchema,
);

export default EmailChangeToken;
