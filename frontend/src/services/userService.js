import api from "./api.js";

// Get authenticated user's profile

export const getProfile = async ({ signal } = {}) => {
  const response = await api.get(
    "/users/profile",
    {
      signal,
    },
  );

  return response.data;
};

// Update profile

export const updateProfile = async (data) => {
  const response = await api.patch(
    "/users/profile",
    data,
  );

  return response.data;
};

// Change password

export const changePassword = async (data) => {
  const response = await api.patch(
    "/users/change-password",
    data,
  );

  return response.data;
};

// Request email change

export const changeEmail = async (data) => {
  const response = await api.post(
    "/users/change-email",
    data,
  );

  return response.data;
};

// Verify new email

export const verifyEmail = async (data) => {
  const response = await api.post(
    "/users/verify-email",
    data,
  );

  return response.data;
};