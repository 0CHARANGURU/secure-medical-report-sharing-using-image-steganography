import api from "./api.js";

// Login user

export const loginAPI = async (credentials) => {
  const response = await api.post(
    "/auth/login",
    credentials,
  );

  return response.data;
};

// Logout user

export const logoutAPI = async () => {
  const response = await api.post("/auth/logout");

  return response.data;
};

// Get currently authenticated user

export const getMeAPI = async () => {
  const response = await api.get("/auth/me");

  return response.data;
};

// Change temporary password

export const firstLoginAPI = async (passwords) => {
  const response = await api.post(
    "/auth/first-login",
    passwords,
  );

  return response.data;
};

// Forgot password - Phase 4

export const forgotPassword = async (data) => {
  const response = await api.post(
    "/auth/forgot-password",
    data,
  );

  return response.data;
};

// Reset password - Phase 4

export const resetPassword = async (data) => {
  const response = await api.post(
    "/auth/reset-password",
    data,
  );

  return response.data;
};