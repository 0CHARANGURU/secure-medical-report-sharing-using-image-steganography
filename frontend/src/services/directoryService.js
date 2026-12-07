import api from "./api.js";

// ======================================================
// SEARCH PATIENT BY PERMANENT IDENTIFIER
// ======================================================

export const searchPatientById = async (patientCode) => {
    const response = await api.get(
        `/directory/patients/${encodeURIComponent(patientCode)}`
    );

    return response.data;
};

// ======================================================
// GET DOCTOR DIRECTORY
// ======================================================

export const getDoctorDirectory = async (params = {}) => {
    const response = await api.get(
        "/directory/doctors",
        { params }
    );

    return response.data;
};