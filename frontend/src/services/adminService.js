import api from "./api.js";

// Dashboard statistics
export const getDashboardAPI = async () => {
    const response = await api.get("/admin/dashboard");
    return response.data;
};

// Create doctor
export const createDoctorAPI = async (data) => {
    const response = await api.post("/admin/doctors", data);
    return response.data;
};

// Create patient
export const createPatientAPI = async (data) => {
    const response = await api.post("/admin/patients", data);
    return response.data;
};

// Get all doctors
export const getDoctorsAPI = async () => {
    const response = await api.get("/admin/doctors");
    return response.data;
};

// Get all patients
export const getPatientsAPI = async () => {
    const response = await api.get("/admin/patients");
    return response.data;
};

// Get individual doctor
export const getDoctorDetailsAPI = async (id) => {
    const response = await api.get(`/admin/doctors/${id}`);
    return response.data;
};

// Get individual patient
export const getPatientDetailsAPI = async (id) => {
    const response = await api.get(`/admin/patients/${id}`);
    return response.data;
};

// Activate or deactivate account
export const updateAccountStatusAPI = async (
    id,
    isActive
) => {
    const response = await api.patch(
        `/admin/users/${id}/status`,
        { isActive }
    );

    return response.data;
};

// Resend temporary credentials
export const resendCredentialsAPI = async (id) => {
    const response = await api.post(
        `/admin/users/${id}/resend-credentials`
    );

    return response.data;
};