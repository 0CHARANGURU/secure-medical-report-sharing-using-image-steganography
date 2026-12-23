import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import DoctorPatient from "../models/DoctorPatient.js";

import ApiError from "../utils/ApiError.js";

import {
  validateObjectId,
  validatePatientSearch,
  validatePagination,
} from "../validators/relationshipValidator.js";

// ======================================================
// INTERNAL HELPER: VERIFY DIRECTORY ACCESS
// ======================================================

const ensureDirectoryAccess = async (userId, allowedRoles) => {
  validateObjectId(userId, "user ID");

  const user = await User.findOne({
    _id: userId,
    role: {
      $in: allowedRoles,
    },
    isActive: true,
  }).select("_id role");

  if (!user) {
    throw new ApiError(403, "Directory access denied");
  }

  return user;
};

// ======================================================
// 1. SEARCH PATIENT USING PERMANENT PATIENT ID
// ======================================================

export const searchPatientById = async (doctorId, patientCode) => {
  await ensureDirectoryAccess(doctorId, ["doctor"]);

  const normalizedCode = validatePatientSearch(patientCode);

  const patient = await User.findOne({
    userId: normalizedCode,
    role: "patient",
    isActive: true,
  })
    .select("_id userId name")
    .lean();

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  const relationship = await DoctorPatient.findOne({
    doctor: doctorId,
    patient: patient._id,
  })
    .select("_id status requestVersion")
    .lean();

  return {
    _id: patient._id,
    patientId: patient.userId,
    name: patient.name,

    relationship: relationship
      ? {
          id: relationship._id,
          status: relationship.status,
          requestVersion: relationship.requestVersion,
        }
      : null,
  };
};

// ======================================================
// 2. GET DOCTOR DIRECTORY
// ======================================================

export const getDoctorDirectory = async (requesterId, query = {}) => {
  const requester = await ensureDirectoryAccess(requesterId, [
    "doctor",
    "patient",
  ]);

  const { page, limit, skip } = validatePagination(query);

  const filter = {
    role: "doctor",
    isActive: true,

    // Exclude the requesting doctor
    _id: {
      $ne: requester._id,
    },
  };
  const search = query.search?.trim();

if (search) {
    const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );

    const searchRegex = new RegExp(escapedSearch, "i");

    filter.$or = [
        { name: searchRegex },
        { userId: searchRegex }
    ];
}

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("_id userId name")
      .sort({ name: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    User.countDocuments(filter),
  ]);

  const userIds = users.map((user) => user._id);

  const profiles = await Doctor.find({
    userId: {
      $in: userIds,
    },
  })
    .select("userId specialization hospital qualification")
    .lean();

  const profileMap = new Map(
    profiles.map((profile) => [profile.userId.toString(), profile]),
  );

  const doctors = users.map((user) => {
    const profile = profileMap.get(user._id.toString());

    return {
      _id: user._id,
      doctorId: user.userId,
      name: user.name,

      specialization: profile?.specialization ?? null,

      hospital: profile?.hospital ?? null,

      qualification: profile?.qualification ?? null,
    };
  });

  return {
    doctors,

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};
