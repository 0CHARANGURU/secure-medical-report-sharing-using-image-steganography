import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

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

import { logoutUser, clearAuth, checkAuth } from "./authSlice.js";

// Initial state

const initialState = {
  doctors: [],
  patients: [],
  selectedAccount: null,
  stats: null,

  loading: false,
  submitting: false,

  error: null,
};

// Common error handler

const getErrorMessage = (error, fallback) => {
  return error.response?.data?.message || fallback;
};

// Get dashboard statistics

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

// Create doctor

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

// Create patient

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

// Get doctors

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

// Get patients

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

// Get doctor details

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

// Get patient details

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

// Update account status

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

// Resend credentials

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

// Common reducer functions

const startLoading = (state) => {
  state.loading = true;
  state.error = null;
};

// const stopLoading = (state, action) => {
//     state.loading = false;
//     state.error = action.payload || "Request failed";
// };

const stopLoading = (state, action) => {
  // Ignore intentionally cancelled requests
  if (action.meta.aborted) {
    return;
  }

  state.loading = false;

  state.error = action.payload || action.error?.message || "Request failed";
};

const startSubmitting = (state) => {
  state.submitting = true;
  state.error = null;
};

const stopSubmitting = (state, action) => {
  state.submitting = false;
  state.error = action.payload || "Request failed";
};

const submitSuccess = (state) => {
  state.submitting = false;
};

// Update account in existing lists

const syncAccount = (state, user) => {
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

// User slice

const userSlice = createSlice({
  name: "users",

  initialState,

  reducers: {
    clearUserError: (state) => {
      state.error = null;
    },

    clearSelectedAccount: (state) => {
      state.selectedAccount = null;
    },

    resetUsers: () => initialState,
  },

  extraReducers: (builder) => {
    builder

      // DASHBOARD

      .addCase(fetchDashboard.pending, startLoading)

      // .addCase(
      //     fetchDashboard.fulfilled,
      //     (state, action) => {
      //         state.loading = false;
      //         state.stats = action.payload;
      //     }
      // )
      .addCase(fetchDashboard.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.stats = action.payload;
      })

      .addCase(fetchDashboard.rejected, stopLoading)

      // CREATE DOCTOR

      .addCase(createDoctor.pending, startSubmitting)

      .addCase(createDoctor.fulfilled, submitSuccess)

      .addCase(createDoctor.rejected, stopSubmitting)

      // CREATE PATIENT

      .addCase(createPatient.pending, startSubmitting)

      .addCase(createPatient.fulfilled, submitSuccess)

      .addCase(createPatient.rejected, stopSubmitting)

      // GET DOCTORS

      .addCase(fetchDoctors.pending, startLoading)

      // .addCase(
      //     fetchDoctors.fulfilled,
      //     (state, action) => {
      //         state.loading = false;
      //         state.doctors = action.payload;
      //     }
      // )
      .addCase(fetchDoctors.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.doctors = action.payload;
      })

      .addCase(fetchDoctors.rejected, stopLoading)

      // GET PATIENTS

      .addCase(fetchPatients.pending, startLoading)

      // .addCase(
      //     fetchPatients.fulfilled,
      //     (state, action) => {
      //         state.loading = false;
      //         state.patients = action.payload;
      //     }
      // )
      .addCase(fetchPatients.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.patients = action.payload;
      })

      .addCase(fetchPatients.rejected, stopLoading)

      // DOCTOR DETAILS

      .addCase(fetchDoctorDetails.pending, (state) => {
        startLoading(state);
        state.selectedAccount = null;
      })

      // .addCase(
      //     fetchDoctorDetails.fulfilled,
      //     (state, action) => {
      //         state.loading = false;
      //         state.selectedAccount = action.payload;
      //     }
      // )
      .addCase(fetchDoctorDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.selectedAccount = action.payload;
      })

      .addCase(fetchDoctorDetails.rejected, stopLoading)

      // PATIENT DETAILS

      .addCase(fetchPatientDetails.pending, (state) => {
        startLoading(state);
        state.selectedAccount = null;
      })

      // .addCase(
      //     fetchPatientDetails.fulfilled,
      //     (state, action) => {
      //         state.loading = false;
      //         state.selectedAccount = action.payload;
      //     }
      // )
      .addCase(fetchPatientDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        state.selectedAccount = action.payload;
      })

      .addCase(fetchPatientDetails.rejected, stopLoading)

      // ACCOUNT STATUS

      .addCase(updateAccountStatus.pending, startSubmitting)

      .addCase(updateAccountStatus.fulfilled, (state, action) => {
        state.submitting = false;

        syncAccount(state, action.payload.data);
      })

      .addCase(updateAccountStatus.rejected, stopSubmitting)

      // RESEND CREDENTIALS

      .addCase(resendCredentials.pending, startSubmitting)

      .addCase(resendCredentials.fulfilled, (state, action) => {
        state.submitting = false;

        syncAccount(state, action.payload.data.user);
      })

      .addCase(resendCredentials.rejected, stopSubmitting)

      // CLEAR ADMIN DATA AFTER LOGOUT

      .addCase(logoutUser.fulfilled, () => initialState)

      .addCase(clearAuth, () => initialState)

      .addCase(checkAuth.rejected, () => initialState);
  },
});

export const { clearUserError, clearSelectedAccount, resetUsers } =
  userSlice.actions;

export default userSlice.reducer;
