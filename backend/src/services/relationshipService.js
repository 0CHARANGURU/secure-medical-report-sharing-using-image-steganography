import { recordRelationshipActivity } from "./activityEventService.js";
import { AUDIT_ACTIONS } from "../constants/auditActions.js";
import User from "../models/User.js";
import DoctorPatient from "../models/DoctorPatient.js";

import ApiError from "../utils/ApiError.js";

import { RELATIONSHIP_STATUS } from "../constants/relationshipStatus.js";

import {
  validateObjectId,
  validateRelationshipRequest,
  validateRelationshipId,
  validateRelationshipStatus,
  validateRequestVersion,
  validatePagination,
} from "../validators/relationshipValidator.js";

const STATUS = RELATIONSHIP_STATUS;

const SAFE_USER_FIELDS = "_id userId name role";

// ======================================================
// INTERNAL HELPER: VERIFY ACTIVE USER AND ROLE
// ======================================================

const ensureActiveUser = async (userId, role) => {
  validateObjectId(userId, "user ID");

  const user = await User.findOne({
    _id: userId,
    role,
    isActive: true,
  }).select(SAFE_USER_FIELDS);

  if (!user) {
    throw new ApiError(404, `Active ${role} not found`);
  }

  return user;
};

// ======================================================
// INTERNAL HELPER: POPULATE RELATIONSHIP
// ======================================================

const populateRelationship = async (relationship) => {
  await relationship.populate([
    {
      path: "doctor",
      select: SAFE_USER_FIELDS,
    },
    {
      path: "patient",
      select: SAFE_USER_FIELDS,
    },
  ]);

  return relationship;
};

// ======================================================
// 1. SEND RELATIONSHIP REQUEST
// ======================================================

export const sendRelationshipRequest = async (doctorId, requestData) => {
  const { patientId, reason } = validateRelationshipRequest(requestData);

  await Promise.all([
    ensureActiveUser(doctorId, "doctor"),
    ensureActiveUser(patientId, "patient"),
  ]);

  const existingRelationship = await DoctorPatient.findOne({
    doctor: doctorId,
    patient: patientId,
  });

  // First-time request
  if (!existingRelationship) {
    try {
      const relationship = await DoctorPatient.create({
        doctor: doctorId,
        patient: patientId,
        reason,
        status: STATUS.PENDING,
        requestedAt: new Date(),
      });

      await recordRelationshipActivity(AUDIT_ACTIONS.RELATIONSHIP_REQUESTED, relationship, doctorId, "doctor");
      return populateRelationship(relationship);
    } catch (error) {
      if (error.code === 11000) {
        throw new ApiError(409, "Relationship request already exists");
      }

      throw error;
    }
  }

  // Prevent duplicate pending requests
  if (existingRelationship.status === STATUS.PENDING) {
    throw new ApiError(409, "A relationship request is already pending");
  }

  // Prevent duplicate approved relationships
  if (existingRelationship.status === STATUS.APPROVED) {
    throw new ApiError(409, "Patient is already associated with this doctor");
  }

  // Re-request after rejection or revocation
  const updatedRelationship = await DoctorPatient.findOneAndUpdate(
    {
      _id: existingRelationship._id,

      status: {
        $in: [STATUS.REJECTED, STATUS.REVOKED],
      },

      requestVersion: existingRelationship.requestVersion,
    },

    {
      $set: {
        status: STATUS.PENDING,
        reason,
        requestedAt: new Date(),
        respondedAt: null,
        revokedAt: null,
      },

      $inc: {
        requestVersion: 1,
      },
    },

    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!updatedRelationship) {
    throw new ApiError(409, "Relationship status changed. Please try again.");
  }

  await recordRelationshipActivity(AUDIT_ACTIONS.RELATIONSHIP_REQUESTED, updatedRelationship, doctorId, "doctor");
  return populateRelationship(updatedRelationship);
};

// ======================================================
// 2. GET DOCTOR'S SENT REQUESTS
// ======================================================

export const getSentRequests = async (doctorId, query = {}) => {
  await ensureActiveUser(doctorId, "doctor");

  const status = validateRelationshipStatus(query.status);

  const { page, limit, skip } = validatePagination(query);

  const filter = {
    doctor: doctorId,
  };

  if (status) {
    filter.status = status;
  }

  const [relationships, total] = await Promise.all([
    DoctorPatient.find(filter)
      .populate("patient", SAFE_USER_FIELDS)
      .sort({ requestedAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    DoctorPatient.countDocuments(filter),
  ]);

  return {
    relationships,

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ======================================================
// 3. GET PATIENT'S RECEIVED REQUESTS
// ======================================================

export const getReceivedRequests = async (patientId, query = {}) => {
  await ensureActiveUser(patientId, "patient");

  const status = validateRelationshipStatus(query.status);

  const { page, limit, skip } = validatePagination(query);

  const filter = {
    patient: patientId,
  };

  if (status) {
    filter.status = status;
  }

  const [relationships, total] = await Promise.all([
    DoctorPatient.find(filter)
      .populate("doctor", SAFE_USER_FIELDS)
      .sort({ requestedAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    DoctorPatient.countDocuments(filter),
  ]);

  return {
    relationships,

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ======================================================
// 4. APPROVE RELATIONSHIP REQUEST
// ======================================================

export const approveRelationship = async (
  patientId,
  relationshipId,
  requestVersion,
) => {
  validateRelationshipId(relationshipId);
  validateRequestVersion(requestVersion);

  await ensureActiveUser(patientId, "patient");

  const existingRelationship = await DoctorPatient.findOne({
    _id: relationshipId,
    patient: patientId,
  });

  if (!existingRelationship) {
    throw new ApiError(404, "Relationship request not found");
  }

  await ensureActiveUser(existingRelationship.doctor, "doctor");

  const relationship = await DoctorPatient.findOneAndUpdate(
    {
      _id: relationshipId,
      patient: patientId,
      status: STATUS.PENDING,
      requestVersion,
    },

    {
      $set: {
        status: STATUS.APPROVED,
        respondedAt: new Date(),
        revokedAt: null,
      },
    },

    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!relationship) {
    throw new ApiError(409, "Request is no longer pending or has changed");
  }

  await recordRelationshipActivity(AUDIT_ACTIONS.RELATIONSHIP_APPROVED, relationship, patientId, "patient");
  return populateRelationship(relationship);
};

// ======================================================
// 5. REJECT RELATIONSHIP REQUEST
// ======================================================

export const rejectRelationship = async (
  patientId,
  relationshipId,
  requestVersion,
) => {
  validateRelationshipId(relationshipId);
  validateRequestVersion(requestVersion);

  await ensureActiveUser(patientId, "patient");

  const relationship = await DoctorPatient.findOneAndUpdate(
    {
      _id: relationshipId,
      patient: patientId,
      status: STATUS.PENDING,
      requestVersion,
    },

    {
      $set: {
        status: STATUS.REJECTED,
        respondedAt: new Date(),
      },
    },

    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!relationship) {
    throw new ApiError(404, "Matching pending request not found");
  }

  await recordRelationshipActivity(AUDIT_ACTIONS.RELATIONSHIP_REJECTED, relationship, patientId, "patient");
  return populateRelationship(relationship);
};

// ======================================================
// 6. REVOKE EXISTING RELATIONSHIP
// ======================================================

export const revokeRelationship = async (
  patientId,
  relationshipId,
  requestVersion,
) => {
  validateRelationshipId(relationshipId);
  validateRequestVersion(requestVersion);

  await ensureActiveUser(patientId, "patient");

  const relationship = await DoctorPatient.findOneAndUpdate(
    {
      _id: relationshipId,
      patient: patientId,
      status: STATUS.APPROVED,
      requestVersion,
    },

    {
      $set: {
        status: STATUS.REVOKED,
        revokedAt: new Date(),
      },
    },

    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!relationship) {
    throw new ApiError(404, "Matching approved relationship not found");
  }

  await recordRelationshipActivity(AUDIT_ACTIONS.RELATIONSHIP_REVOKED, relationship, patientId, "patient");
  return populateRelationship(relationship);
};

// ======================================================
// INTERNAL HELPER: GET ACTIVE ASSOCIATIONS
// ======================================================

const getActiveAssociations = async (
  ownerField,
  ownerId,
  memberField,
  memberRole,
  query = {},
) => {
  const { page, limit, skip } = validatePagination(query);

  const [result] = await DoctorPatient.aggregate([
    {
      $match: {
        [ownerField]: ownerId,
        status: STATUS.APPROVED,
      },
    },

    {
      $lookup: {
        from: User.collection.name,
        localField: memberField,
        foreignField: "_id",
        as: memberField,
      },
    },

    {
      $unwind: `$${memberField}`,
    },

    {
      $match: {
        [`${memberField}.isActive`]: true,
        [`${memberField}.role`]: memberRole,
      },
    },

    {
      $project: {
        _id: 1,
        status: 1,
        requestedAt: 1,
        respondedAt: 1,
        requestVersion: 1,

        [`${memberField}._id`]: 1,
        [`${memberField}.userId`]: 1,
        [`${memberField}.name`]: 1,
        [`${memberField}.role`]: 1,
      },
    },

    {
      $facet: {
        relationships: [
          {
            $sort: {
              respondedAt: -1,
              _id: -1,
            },
          },
          { $skip: skip },
          { $limit: limit },
        ],

        metadata: [{ $count: "total" }],
      },
    },
  ]);

  const total = result?.metadata?.[0]?.total ?? 0;

  return {
    relationships: result?.relationships ?? [],

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ======================================================
// 7. GET DOCTOR'S ASSOCIATED PATIENTS
// ======================================================

export const getMyPatients = async (doctorId, query = {}) => {
  const doctor = await ensureActiveUser(doctorId, "doctor");

  return getActiveAssociations(
    "doctor",
    doctor._id,
    "patient",
    "patient",
    query,
  );
};

// ======================================================
// 8. GET PATIENT'S ASSOCIATED DOCTORS
// ======================================================

export const getMyDoctors = async (patientId, query = {}) => {
  const patient = await ensureActiveUser(patientId, "patient");

  return getActiveAssociations(
    "patient",
    patient._id,
    "doctor",
    "doctor",
    query,
  );
};

// ======================================================
// 9. CHECK APPROVED RELATIONSHIP
// ======================================================

export const hasApprovedRelationship = async (doctorId, patientId) => {
  validateObjectId(doctorId, "doctor ID");
  validateObjectId(patientId, "patient ID");

  const [doctor, patient, relationship] = await Promise.all([
    User.exists({
      _id: doctorId,
      role: "doctor",
      isActive: true,
    }),

    User.exists({
      _id: patientId,
      role: "patient",
      isActive: true,
    }),

    DoctorPatient.exists({
      doctor: doctorId,
      patient: patientId,
      status: STATUS.APPROVED,
    }),
  ]);

  return Boolean(doctor && patient && relationship);
};

// ======================================================
// 10. REQUIRE APPROVED RELATIONSHIP
// ======================================================

export const requireApprovedRelationship = async (doctorId, patientId) => {
  const isApproved = await hasApprovedRelationship(doctorId, patientId);

  if (!isApproved) {
    throw new ApiError(
      403,
      "An active approved doctor-patient relationship is required",
    );
  }

  return true;
};
