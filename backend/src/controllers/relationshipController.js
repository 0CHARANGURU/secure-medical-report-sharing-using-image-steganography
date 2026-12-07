import asyncHandler from "../utils/asyncHandler.js";

import {sendRelationshipRequest,getSentRequests,getReceivedRequests,approveRelationship,
  rejectRelationship,revokeRelationship,getMyPatients,getMyDoctors,} from "../services/relationshipService.js";

// ======================================================
// 1. SEND RELATIONSHIP REQUEST
// POST /api/relationships/request
// ======================================================

export const sendRequest = asyncHandler(async (req, res) => {
  const relationship = await sendRelationshipRequest(req.user._id, req.body);

  return res.status(201).json({
    success: true,
    message: "Relationship request sent successfully",
    data: relationship,
  });
});

// ======================================================
// 2. GET SENT REQUESTS
// GET /api/relationships/sent
// ======================================================

export const getSent = asyncHandler(async (req, res) => {
  const result = await getSentRequests(req.user._id, req.query);

  return res.status(200).json({
    success: true,
    message: "Sent requests fetched successfully",
    data: result.relationships,
    pagination: result.pagination,
  });
});

// ======================================================
// 3. GET RECEIVED REQUESTS
// GET /api/relationships/received
// ======================================================

export const getReceived = asyncHandler(async (req, res) => {
  const result = await getReceivedRequests(req.user._id, req.query);

  return res.status(200).json({
    success: true,
    message: "Received requests fetched successfully",
    data: result.relationships,
    pagination: result.pagination,
  });
});

// ======================================================
// 4. APPROVE RELATIONSHIP
// PATCH /api/relationships/:id/approve
// ======================================================

export const approveRequest = asyncHandler(async (req, res) => {
  const relationship = await approveRelationship(
    req.user._id,
    req.params.id,
    req.body?.requestVersion,
  );

  return res.status(200).json({
    success: true,
    message: "Relationship request approved successfully",
    data: relationship,
  });
});

// ======================================================
// 5. REJECT RELATIONSHIP
// PATCH /api/relationships/:id/reject
// ======================================================

export const rejectRequest = asyncHandler(async (req, res) => {
  const relationship = await rejectRelationship(
    req.user._id,
    req.params.id,
    req.body?.requestVersion,
  );

  return res.status(200).json({
    success: true,
    message: "Relationship request rejected successfully",
    data: relationship,
  });
});

// ======================================================
// 6. REVOKE RELATIONSHIP
// PATCH /api/relationships/:id/revoke
// ======================================================

export const revokeRequest = asyncHandler(async (req, res) => {
  const relationship = await revokeRelationship(
    req.user._id,
    req.params.id,
    req.body?.requestVersion,
  );

  return res.status(200).json({
    success: true,
    message: "Relationship revoked successfully",
    data: relationship,
  });
});

// ======================================================
// 7. GET MY PATIENTS
// GET /api/relationships/my-patients
// ======================================================

export const listMyPatients = asyncHandler(async (req, res) => {
  const result = await getMyPatients(req.user._id, req.query);

  return res.status(200).json({
    success: true,
    message: "Associated patients fetched successfully",
    data: result.relationships,
    pagination: result.pagination,
  });
});

// ======================================================
// 8. GET MY DOCTORS
// GET /api/relationships/my-doctors
// ======================================================

export const listMyDoctors = asyncHandler(async (req, res) => {
  const result = await getMyDoctors(req.user._id, req.query);

  return res.status(200).json({
    success: true,
    message: "Associated doctors fetched successfully",
    data: result.relationships,
    pagination: result.pagination,
  });
});
