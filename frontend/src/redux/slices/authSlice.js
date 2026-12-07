import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import {
  loginAPI,
  logoutAPI,
  getMeAPI,
  firstLoginAPI,
} from "../../services/authService.js";

// Initial state

const initialState = {
  user: null,

  isAuthenticated: false,

  initialized: false,

  loading: false,

  error: null,

  requestId: null,
};

// Common error handler

const getErrorMessage = (error, fallback) => {
  if (typeof error === "string") {
    return error;
  }

  return error?.response?.data?.message || error?.message || fallback;
};

// Login

export const loginUser = createAsyncThunk(
  "auth/login",

  async (credentials, { rejectWithValue }) => {
    try {
      const data = await loginAPI(credentials);

      return data.user;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Login failed"));
    }
  },
);

// Check existing authentication

export const checkAuth = createAsyncThunk(
  "auth/checkAuth",

  async (_, { rejectWithValue }) => {
    try {
      const data = await getMeAPI();

      return data.user;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Session unavailable"));
    }
  },

  {
    condition: (_, { getState }) => {
      const auth = getState().auth;

      return !auth.initialized && !auth.loading && !auth.requestId;
    },
  },
);

// Logout

export const logoutUser = createAsyncThunk(
  "auth/logout",

  async (_, { rejectWithValue }) => {
    try {
      await logoutAPI();

      return true;
    } catch (error) {
      // Expired session is already unauthenticated

      if (error?.response?.status === 401) {
        return true;
      }

      return rejectWithValue(getErrorMessage(error, "Logout failed"));
    }
  },
);

// Change initial password

export const changeInitialPassword = createAsyncThunk(
  "auth/firstLogin",

  async (passwords, { rejectWithValue }) => {
    try {
      const data = await firstLoginAPI(passwords);

      return data.user;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Password change failed"));
    }
  },
);

// Common authentication state handlers

const startRequest = (state, action) => {
  state.loading = true;

  state.error = null;

  state.requestId = action.meta.requestId;
};

const isCurrentRequest = (state, action) => {
  return state.requestId === action.meta.requestId;
};

const clearSession = (state) => {
  state.user = null;

  state.isAuthenticated = false;

  state.initialized = true;

  state.loading = false;

  state.error = null;

  state.requestId = null;
};

// Authentication slice

const authSlice = createSlice({
  name: "auth",

  initialState,

  reducers: {
    clearError: (state) => {
      state.error = null;
    },

    clearAuth: (state) => {
      clearSession(state);
    },

    updateAuthUser: (state, action) => {
      if (state.user) {
        state.user = {
          ...state.user,

          ...action.payload,
        };
      }
    },
  },

  extraReducers: (builder) => {
    builder

      // ==========================
      // LOGIN
      // ==========================

      .addCase(loginUser.pending, startRequest)

      .addCase(loginUser.fulfilled, (state, action) => {
        if (!isCurrentRequest(state, action)) return;

        state.loading = false;

        state.user = action.payload;

        state.isAuthenticated = Boolean(action.payload);

        state.initialized = true;

        state.error = null;

        state.requestId = null;
      })

      .addCase(loginUser.rejected, (state, action) => {
        if (!isCurrentRequest(state, action)) return;

        clearSession(state);

        if (!action.meta.aborted) {
          state.error = action.payload || "Login failed";
        }
      })

      // ==========================
      // CHECK AUTHENTICATION
      // ==========================

      .addCase(checkAuth.pending, (state, action) => {
        state.initialized = false;

        state.requestId = action.meta.requestId;
      })

      .addCase(checkAuth.fulfilled, (state, action) => {
        if (!isCurrentRequest(state, action)) return;

        state.user = action.payload;

        state.isAuthenticated = Boolean(action.payload);

        state.initialized = true;

        state.loading = false;

        state.error = null;

        state.requestId = null;
      })

      .addCase(checkAuth.rejected, (state, action) => {
        if (!isCurrentRequest(state, action)) return;

        if (action.meta.aborted) {
          state.initialized = true;
          state.requestId = null;
          return;
        }

        clearSession(state);
      })

      // ==========================
      // LOGOUT
      // ==========================

      .addCase(logoutUser.pending, startRequest)

      .addCase(logoutUser.fulfilled, (state, action) => {
        if (!isCurrentRequest(state, action)) return;

        clearSession(state);
      })

      .addCase(logoutUser.rejected, (state, action) => {
        if (!isCurrentRequest(state, action)) return;

        state.loading = false;

        state.requestId = null;

        if (!action.meta.aborted) {
          state.error = action.payload || "Logout failed";
        }
      })

      // ==========================
      // FIRST LOGIN PASSWORD CHANGE
      // ==========================

      .addCase(changeInitialPassword.pending, startRequest)

      .addCase(changeInitialPassword.fulfilled, (state, action) => {
        if (!isCurrentRequest(state, action)) return;

        state.loading = false;

        state.user = action.payload;

        state.isAuthenticated = Boolean(action.payload);

        state.initialized = true;

        state.error = null;

        state.requestId = null;
      })

      .addCase(changeInitialPassword.rejected, (state, action) => {
        if (!isCurrentRequest(state, action)) return;

        state.loading = false;

        state.requestId = null;

        if (!action.meta.aborted) {
          state.error = action.payload || "Password change failed";
        }
      });
  },
});

// Export reducer actions

export const {
  clearError,

  clearAuth,

  updateAuthUser,
} = authSlice.actions;

export default authSlice.reducer; 
