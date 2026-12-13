import mongoose from "mongoose";

const { Schema, model } = mongoose;

// Supported report categories

export const REPORT_TYPES = Object.freeze([
  "blood_test",
  "urine_test",
  "scan",
  "xray",
  "prescription",
  "diagnosis",
  "discharge_summary",
  "medical_certificate",
  "other",
]);

export const REPORT_STATUS = Object.freeze({
  PROCESSING: "processing",
  ACTIVE: "active",
  FAILED: "failed",
});

// Medical report schema

const medicalReportSchema = new Schema(
  {
    doctorId: {
      type: Schema.Types.ObjectId,

      ref: "User",

      required: true,

      immutable: true,
    },

    patientId: {
      type: Schema.Types.ObjectId,

      ref: "User",

      required: true,

      immutable: true,
    },

    title: {
      type: String,

      required: true,

      trim: true,

      minlength: 3,

      maxlength: 150,
    },

    description: {
      type: String,

      trim: true,

      maxlength: 2000,

      default: "",
    },

    reportType: {
      type: String,

      enum: REPORT_TYPES,

      default: "other",

      required: true,
    },

    originalFileName: {
      type: String,

      required: true,

      maxlength: 255,

      immutable: true,
    },

    mimeType: {
      type: String,

      enum: [
        "application/pdf",
        "text/plain",
      ],

      required: true,

      immutable: true,
    },

    fileSize: {
      type: Number,

      required: true,

      min: 1,

      immutable: true,
    },

    originalFileHash: {
      type: String,

      required: true,

      match: /^[a-f0-9]{64}$/,

      select: false,

      immutable: true,
    },

    stegoImageHash: {
      type: String,

      match: /^[a-f0-9]{64}$/,

      required: function () {
        return this.status === REPORT_STATUS.ACTIVE;
      },

      select: false,
    },

    stegoImageSize: {
      type: Number,

      min: 1,

      required: function () {
        return this.status === REPORT_STATUS.ACTIVE;
      },

      select: false,
    },

    cloudinaryPublicId: {
      type: String,

      required: true,

      select: false,

      immutable: true,
    },

    cloudinaryAssetId: {
      type: String,

      required: function () {
        return this.status === REPORT_STATUS.ACTIVE;
      },

      select: false,
    },

    cloudinaryResourceType: {
      type: String,

      enum: ["raw"],

      default: "raw",

      select: false,

      immutable: true,
    },

    cloudinaryDeliveryType: {
      type: String,

      enum: ["authenticated"],

      default: "authenticated",

      select: false,

      immutable: true,
    },

    status: {
      type: String,

      enum: Object.values(REPORT_STATUS),

      default: REPORT_STATUS.PROCESSING,

      required: true,
    },
  },

  {
    timestamps: true,

    versionKey: false,
  }
);

// ==========================================
// INDEXES
// ==========================================

// Reports uploaded by a doctor

medicalReportSchema.index({
  doctorId: 1,

  status: 1,

  createdAt: -1,
});

// Reports belonging to a patient

medicalReportSchema.index({
  patientId: 1,

  status: 1,

  createdAt: -1,
});

// Doctor-patient report lookup

medicalReportSchema.index({
  doctorId: 1,

  patientId: 1,

  createdAt: -1,
});

// Unique Cloudinary asset path

medicalReportSchema.index(
  {
    cloudinaryPublicId: 1,
  },
  {
    unique: true,
  }
);

// ==========================================
// SERIALIZATION PROTECTION
// ==========================================

const privateFields = [
  "originalFileHash",
  "stegoImageHash",
  "stegoImageSize",
  "cloudinaryPublicId",
  "cloudinaryAssetId",
  "cloudinaryResourceType",
  "cloudinaryDeliveryType",
];

medicalReportSchema.set("toJSON", {
  transform: (_doc, ret) => {
    for (const field of privateFields) {
      delete ret[field];
    }

    return ret;
  },
});

const MedicalReport = model(
  "MedicalReport",
  medicalReportSchema
);

export default MedicalReport;