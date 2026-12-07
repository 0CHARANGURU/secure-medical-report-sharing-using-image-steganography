import mongoose from "mongoose";

import {
  RELATIONSHIP_STATUS,
  RELATIONSHIP_STATUS_VALUES,
} from "../constants/relationshipStatus.js";

const doctorPatientSchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    status: {
      type: String,
      enum: RELATIONSHIP_STATUS_VALUES,
      default: RELATIONSHIP_STATUS.PENDING,
      required: true,
    },

    reason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    requestedAt: {
      type: Date,
      default: Date.now,
    },

    respondedAt: {
      type: Date,
      default: null,
    },

    revokedAt: {
      type: Date,
      default: null,
    },

    requestVersion: {
      type: Number,
      default: 1,
      min: 1,
    },
  },

  {
    timestamps: true,
    versionKey: false,
  },
);

// Prevent duplicate doctor-patient relationships
doctorPatientSchema.index(
  {
    doctor: 1,
    patient: 1,
  },
  {
    unique: true,
  },
);

// Optimize doctor relationship queries
doctorPatientSchema.index({
  doctor: 1,
  status: 1,
  requestedAt: -1,
});

// Optimize patient relationship queries
doctorPatientSchema.index({
  patient: 1,
  status: 1,
  requestedAt: -1,
});

const DoctorPatient = mongoose.model("DoctorPatient", doctorPatientSchema);

export default DoctorPatient;
