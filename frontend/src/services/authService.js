import api from "./api.js";

// Login user
export const loginAPI = async (credentials) => {

    const response = await api.post(
        "/auth/login",
        credentials
    );

    return response.data;
};

// Logout user
export const logoutAPI = async () => {

    const response = await api.post(
        "/auth/logout"
    );

    return response.data;
};

// Get currently authenticated user
export const getMeAPI = async () => {

    const response = await api.get(
        "/auth/me"
    );

    return response.data;
};

// Change temporary password
export const firstLoginAPI = async (passwords) => {

    const response = await api.post(
        "/auth/first-login",
        passwords
    );

    return response.data;
};