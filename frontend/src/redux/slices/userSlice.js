import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import { getProfile, updateProfile } from "../../services/userService.js";

import {
  getDashboardAPI,
  createDoctorAPI,
  createPatientAPI,
  getDoctorsAPI,
  getPatientsAPI,
  getDoctorDetailsAPI,
  getPatientDetailsAPI,
  updateAccountStatusAPI,
  resendCredentialsAPI,
} from "../../services/adminService.js";

import { loginUser, logoutUser, clearAuth, checkAuth } from "./authSlice.js";

// ==========================
// INITIAL STATE
// ==========================

const initialState = {
  // Administrator management

  doctors: [],

  patients: [],

  selectedAccount: null,

  stats: null,

  loading: false,

  submitting: false,

  error: null,

  // Administrator request tracking

  loadingRequests: {},

  submittingRequests: {},

  authCheckRequestId: null,

  // Personal profile - Phase 4

  myProfile: null,

  profileLoading: false,

  profileUpdating: false,

  profileError: null,

  profileRequestId: null,

  profileUpdateRequestId: null,
};

// ==========================
// COMMON ERROR HANDLER
// ==========================

const getErrorMessage = (error, fallback) => {
  if (typeof error === "string") {
    return error;
  }

  return error?.response?.data?.message || error?.message || fallback;
};

// ==========================
// ADMIN DASHBOARD
// ==========================

export const fetchDashboard = createAsyncThunk(
  "users/dashboard",

  async (_, { rejectWithValue }) => {
    try {
      const response = await getDashboardAPI();

      return response.data;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Unable to load dashboard"),
      );
    }
  },
);

// ==========================
// CREATE DOCTOR
// ==========================

export const createDoctor = createAsyncThunk(
  "users/createDoctor",

  async (data, { rejectWithValue }) => {
    try {
      return await createDoctorAPI(data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Doctor creation failed"));
    }
  },
);

// ==========================
// CREATE PATIENT
// ==========================

export const createPatient = createAsyncThunk(
  "users/createPatient",

  async (data, { rejectWithValue }) => {
    try {
      return await createPatientAPI(data);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Patient creation failed"));
    }
  },
);

// ==========================
// GET DOCTORS
// ==========================

export const fetchDoctors = createAsyncThunk(
  "users/fetchDoctors",

  async (_, { rejectWithValue }) => {
    try {
      const response = await getDoctorsAPI();

      return response.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Unable to load doctors"));
    }
  },
);

// ==========================
// GET PATIENTS
// ==========================

export const fetchPatients = createAsyncThunk(
  "users/fetchPatients",

  async (_, { rejectWithValue }) => {
    try {
      const response = await getPatientsAPI();

      return response.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Unable to load patients"));
    }
  },
);

// ==========================
// GET DOCTOR DETAILS
// ==========================

export const fetchDoctorDetails = createAsyncThunk(
  "users/doctorDetails",

  async (id, { rejectWithValue }) => {
    try {
      const response = await getDoctorDetailsAPI(id);

      return response.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Unable to load doctor"));
    }
  },
);

// ==========================
// GET PATIENT DETAILS
// ==========================

export const fetchPatientDetails = createAsyncThunk(
  "users/patientDetails",

  async (id, { rejectWithValue }) => {
    try {
      const response = await getPatientDetailsAPI(id);

      return response.data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Unable to load patient"));
    }
  },
);

// ==========================
// UPDATE ACCOUNT STATUS
// ==========================

export const updateAccountStatus = createAsyncThunk(
  "users/updateStatus",

  async ({ id, isActive }, { rejectWithValue }) => {
    try {
      return await updateAccountStatusAPI(id, isActive);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Status update failed"));
    }
  },
);

// ==========================
// RESEND CREDENTIALS
// ==========================

export const resendCredentials = createAsyncThunk(
  "users/resendCredentials",

  async (id, { rejectWithValue }) => {
    try {
      return await resendCredentialsAPI(id);
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Unable to resend credentials"),
      );
    }
  },
);

// ==========================
// FETCH PERSONAL PROFILE
// ==========================

export const fetchMyProfile = createAsyncThunk(
  "users/fetchMyProfile",

  async (_, { rejectWithValue, signal }) => {
    try {
      const response = await getProfile({
        signal,
      });

      return response.data;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Unable to retrieve profile."),
      );
    }
  },
);

// ==========================
// UPDATE PERSONAL PROFILE
// ==========================

export const updateMyProfile = createAsyncThunk(
  "users/updateMyProfile",

  async (data, { rejectWithValue }) => {
    try {
      const response = await updateProfile(data);

      return response.data;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Unable to update profile."),
      );
    }
  },
);

// ==========================
// COMMON REDUCER FUNCTIONS
// ==========================

const startLoading = (state, action, key) => {
  state.loadingRequests[key] = action.meta.requestId;

  state.loading = true;

  state.error = null;
};

const finishLoading = (state, action, key) => {
  if (state.loadingRequests[key] !== action.meta.requestId) {
    return false;
  }

  delete state.loadingRequests[key];

  state.loading = Object.keys(state.loadingRequests).length > 0;

  return true;
};

const stopLoading = (state, action, key) => {
  if (!finishLoading(state, action, key)) {
    return;
  }

  if (action.meta.aborted) {
    return;
  }

  state.error = action.payload || action.error?.message || "Request failed";
};

const startSubmitting = (state, action) => {
  state.submittingRequests[action.meta.requestId] = true;

  state.submitting = true;

  state.error = null;
};

const finishSubmitting = (state, action) => {
  const requestId = action.meta.requestId;

  if (!state.submittingRequests[requestId]) {
    return false;
  }

  delete state.submittingRequests[requestId];

  state.submitting = Object.keys(state.submittingRequests).length > 0;

  return true;
};

const stopSubmitting = (state, action) => {
  if (!finishSubmitting(state, action)) {
    return;
  }

  if (action.meta.aborted) {
    return;
  }

  state.error = action.payload || action.error?.message || "Request failed";
};

const submitSuccess = (state, action) => {
  if (!finishSubmitting(state, action)) {
    return;
  }

  state.error = null;
};

// ==========================
// SYNCHRONIZE UPDATED ACCOUNT
// ==========================

const syncAccount = (state, user) => {
  if (!user?._id) {
    return;
  }

  const updateList = (list) => {
    list.forEach((profile) => {
      if (profile.userId?._id === user._id) {
        profile.userId = {
          ...profile.userId,

          ...user,
        };
      }
    });
  };

  updateList(state.doctors);

  updateList(state.patients);

  if (state.selectedAccount?.userId?._id === user._id) {
    state.selectedAccount.userId = {
      ...state.selectedAccount.userId,

      ...user,
    };
  }
};

// ==========================
// CLEAR PROFILE STATE
// ==========================

const resetProfileState = (state) => {
  state.myProfile = null;

  state.profileLoading = false;

  state.profileUpdating = false;

  state.profileError = null;

  state.profileRequestId = null;

  state.profileUpdateRequestId = null;
};

// ==========================
// USER SLICE
// ==========================

const userSlice = createSlice({
  name: "users",

  initialState,

  reducers: {
    clearUserError: (state) => {
      state.error = null;
    },

    clearSelectedAccount: (state) => {
      state.selectedAccount = null;

      delete state.loadingRequests.selectedAccount;

      state.loading = Object.keys(state.loadingRequests).length > 0;
    },

    resetUsers: () => initialState,

    clearMyProfile: (state) => {
      resetProfileState(state);
    },

    clearProfileError: (state) => {
      state.profileError = null;
    },
  },

  extraReducers: (builder) => {
    builder

      // ==========================
      // DASHBOARD
      // ==========================

      .addCase(fetchDashboard.pending, (state, action) => {
        startLoading(state, action, "dashboard");
      })

      .addCase(fetchDashboard.fulfilled, (state, action) => {
        if (!finishLoading(state, action, "dashboard")) return;

        state.stats = action.payload;
      })

      .addCase(fetchDashboard.rejected, (state, action) => {
        stopLoading(state, action, "dashboard");
      })

      // ==========================
      // CREATE DOCTOR
      // ==========================

      .addCase(createDoctor.pending, startSubmitting)

      .addCase(createDoctor.fulfilled, submitSuccess)

      .addCase(createDoctor.rejected, stopSubmitting)

      // ==========================
      // CREATE PATIENT
      // ==========================

      .addCase(createPatient.pending, startSubmitting)

      .addCase(createPatient.fulfilled, submitSuccess)

      .addCase(createPatient.rejected, stopSubmitting)

      // ==========================
      // GET DOCTORS
      // ==========================

      .addCase(fetchDoctors.pending, (state, action) => {
        startLoading(state, action, "doctors");
      })

      .addCase(fetchDoctors.fulfilled, (state, action) => {
        if (!finishLoading(state, action, "doctors")) return;

        state.doctors = action.payload;
      })

      .addCase(fetchDoctors.rejected, (state, action) => {
        stopLoading(state, action, "doctors");
      })

      // ==========================
      // GET PATIENTS
      // ==========================

      .addCase(fetchPatients.pending, (state, action) => {
        startLoading(state, action, "patients");
      })

      .addCase(fetchPatients.fulfilled, (state, action) => {
        if (!finishLoading(state, action, "patients")) return;

        state.patients = action.payload;
      })

      .addCase(fetchPatients.rejected, (state, action) => {
        stopLoading(state, action, "patients");
      })

      // ==========================
      // DOCTOR DETAILS
      // ==========================

      .addCase(fetchDoctorDetails.pending, (state, action) => {
        startLoading(state, action, "selectedAccount");

        state.selectedAccount = null;
      })

      .addCase(fetchDoctorDetails.fulfilled, (state, action) => {
        if (!finishLoading(state, action, "selectedAccount")) return;

        state.selectedAccount = action.payload;
      })

      .addCase(fetchDoctorDetails.rejected, (state, action) => {
        stopLoading(state, action, "selectedAccount");
      })

      // ==========================
      // PATIENT DETAILS
      // ==========================

      .addCase(fetchPatientDetails.pending, (state, action) => {
        startLoading(state, action, "selectedAccount");

        state.selectedAccount = null;
      })

      .addCase(fetchPatientDetails.fulfilled, (state, action) => {
        if (!finishLoading(state, action, "selectedAccount")) return;

        state.selectedAccount = action.payload;
      })

      .addCase(fetchPatientDetails.rejected, (state, action) => {
        stopLoading(state, action, "selectedAccount");
      })

      // ==========================
      // ACCOUNT STATUS
      // ==========================

      .addCase(updateAccountStatus.pending, startSubmitting)

      .addCase(updateAccountStatus.fulfilled, (state, action) => {
        if (!finishSubmitting(state, action)) return;

        state.error = null;

        syncAccount(state, action.payload?.data);
      })

      .addCase(updateAccountStatus.rejected, stopSubmitting)

      // ==========================
      // RESEND CREDENTIALS
      // ==========================

      .addCase(resendCredentials.pending, startSubmitting)

      .addCase(resendCredentials.fulfilled, (state, action) => {
        if (!finishSubmitting(state, action)) return;

        state.error = null;

        syncAccount(state, action.payload?.data?.user);
      })

      .addCase(resendCredentials.rejected, stopSubmitting)

      // ==========================
      // FETCH PERSONAL PROFILE
      // ==========================

      .addCase(fetchMyProfile.pending, (state, action) => {
        state.profileLoading = true;

        state.profileError = null;

        state.myProfile = null;

        state.profileRequestId = action.meta.requestId;
      })

      .addCase(fetchMyProfile.fulfilled, (state, action) => {
        if (state.profileRequestId !== action.meta.requestId) return;

        state.profileLoading = false;

        state.profileError = null;

        state.myProfile = action.payload;

        state.profileRequestId = null;
      })

      .addCase(fetchMyProfile.rejected, (state, action) => {
        if (state.profileRequestId !== action.meta.requestId) return;

        state.profileLoading = false;

        state.profileRequestId = null;

        if (action.meta.aborted) {
          return;
        }

        state.profileError =
          action.payload || action.error?.message || "Unable to load profile.";
      })

      // ==========================
      // UPDATE PERSONAL PROFILE
      // ==========================

      .addCase(updateMyProfile.pending, (state, action) => {
        state.profileUpdating = true;

        state.profileError = null;

        state.profileUpdateRequestId = action.meta.requestId;
      })

      .addCase(updateMyProfile.fulfilled, (state, action) => {
        if (state.profileUpdateRequestId !== action.meta.requestId) return;

        state.profileUpdating = false;

        state.profileError = null;

        state.myProfile = action.payload;

        state.profileUpdateRequestId = null;

        // Ignore outdated profile requests

        state.profileRequestId = null;

        state.profileLoading = false;
      })

      .addCase(updateMyProfile.rejected, (state, action) => {
        if (state.profileUpdateRequestId !== action.meta.requestId) return;

        state.profileUpdating = false;

        state.profileUpdateRequestId = null;

        if (action.meta.aborted) {
          return;
        }

        state.profileError =
          action.payload ||
          action.error?.message ||
          "Unable to update profile.";
      })

      // ==========================
      // SESSION MANAGEMENT
      // ==========================

      .addCase(loginUser.pending, () => initialState)

      .addCase(logoutUser.pending, (state) => {
        state.authCheckRequestId = null;
      })

      .addCase(logoutUser.fulfilled, () => initialState)

      .addCase(clearAuth, () => initialState)

      .addCase(checkAuth.pending, (state, action) => {
        state.authCheckRequestId = action.meta.requestId;
      })

      .addCase(checkAuth.fulfilled, (state, action) => {
        if (state.authCheckRequestId !== action.meta.requestId) {
          return;
        }

        state.authCheckRequestId = null;
      })

      .addCase(checkAuth.rejected, (state, action) => {
        if (state.authCheckRequestId !== action.meta.requestId) {
          return;
        }

        if (action.meta.aborted || action.meta.condition) {
          state.authCheckRequestId = null;
          return;
        }

        return initialState;
      });
  },
});

// Export reducer actions

export const {
  clearUserError,

  clearSelectedAccount,

  resetUsers,

  clearMyProfile,

  clearProfileError,
} = userSlice.actions;

export default userSlice.reducer;
