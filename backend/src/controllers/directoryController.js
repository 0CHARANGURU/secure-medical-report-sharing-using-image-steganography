import asyncHandler from "../utils/asyncHandler.js";

import {
  searchPatientById,
  getDoctorDirectory,
} from "../services/directoryService.js";

// ======================================================
// 1. SEARCH PATIENT
// GET /api/directory/patients/:patientId
// ======================================================

export const searchPatient = asyncHandler(async (req, res) => {
  const patient = await searchPatientById(req.user._id, req.params.patientId);

  return res.status(200).json({
    success: true,
    message: "Patient found successfully",
    data: patient,
  });
});

// ======================================================
// 2. GET DOCTOR DIRECTORY
// GET /api/directory/doctors
// ======================================================

export const listDoctors = asyncHandler(async (req, res) => {
  const result = await getDoctorDirectory(req.user._id, req.query);

  return res.status(200).json({
    success: true,
    message: "Doctor directory fetched successfully",
    data: result.doctors,
    pagination: result.pagination,
  });
});
