import { clearAuth } from "../redux/slices/authSlice.js";

// Common error handler

export const getErrorMessage = (error) => {
  if (typeof error === "string") {
    return error;
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    "Request failed. Please try again."
  );
};

// Password validation

export const validatePassword = (password) => {
  if (typeof password !== "string") {
    return "Password is required.";
  }

  if (password.length < 12) {
    return "Password must contain at least 12 characters.";
  }

  if (new TextEncoder().encode(password).length > 72) {
    return "Password must not exceed 72 bytes.";
  }

  return null;
};

// End authenticated session

export const endAccountSession = (dispatch, navigate) => {
  dispatch(clearAuth());

  navigate("/login", {
    replace: true,
  });
};
