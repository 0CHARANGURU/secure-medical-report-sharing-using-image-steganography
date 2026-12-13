
import {
  createSlice,
  createAsyncThunk,
} from "@reduxjs/toolkit";

import {
  getDoctorReportsAPI,
  getPatientReportsAPI,
  getReceivedReportsAPI,
  getReportDetailsAPI,
} from "../../services/reportService.js";

import {
  getReportErrorMessage,
} from "../../utils/reportUtils.js";

// ==========================================
// ASYNC THUNK FACTORY
// ==========================================

const createReportThunk = (name, apiCall) =>
  createAsyncThunk(
    `reports/${name}`,

    async (params, { rejectWithValue, signal }) => {
      try {
        return await apiCall(params, signal);
      } catch (error) {
        return rejectWithValue(
          await getReportErrorMessage(error)
        );
      }
    }
  );

// ==========================================
// ASYNC ACTIONS
// ==========================================

export const fetchDoctorReports =
  createReportThunk(
    "fetchDoctorReports",
    getDoctorReportsAPI
  );

export const fetchPatientReports =
  createReportThunk(
    "fetchPatientReports",
    getPatientReportsAPI
  );

export const fetchReceivedReports =
  createReportThunk(
    "fetchReceivedReports",
    getReceivedReportsAPI
  );

export const fetchReportDetails =
  createReportThunk(
    "fetchReportDetails",
    getReportDetailsAPI
  );

// ==========================================
// INITIAL STATE
// ==========================================

const createListState = () => ({
  reports: [],

  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  },

  featureAvailable: null,

  loading: false,

  error: null,

  requestId: null,
});

const createInitialState = () => ({
  doctorReports: createListState(),

  patientReports: createListState(),

  receivedReports: createListState(),

  details: {
    report: null,

    loading: false,

    error: null,

    requestId: null,
  },
});

// ==========================================
// LIST REDUCER HANDLERS
// ==========================================

const registerListReducers = (
  builder,
  thunk,
  key
) => {
  builder
    .addCase(thunk.pending, (state, action) => {
      const list = state[key];

      list.loading = true;

      list.error = null;

      list.reports = [];

      list.requestId = action.meta.requestId;
    })

    .addCase(thunk.fulfilled, (state, action) => {
      const list = state[key];

      if (
        list.requestId !== action.meta.requestId
      ) {
        return;
      }

      list.loading = false;

      list.reports =
        action.payload?.reports || [];

      list.pagination =
        action.payload?.pagination ||
        createListState().pagination;

      list.featureAvailable =
        action.payload?.featureAvailable ?? null;

      list.requestId = null;
    })

    .addCase(thunk.rejected, (state, action) => {
      const list = state[key];

      if (
        list.requestId !== action.meta.requestId
      ) {
        return;
      }

      list.loading = false;

      list.requestId = null;

      list.error = action.meta.aborted
        ? null
        : action.payload ||
          action.error.message ||
          "Unable to retrieve reports";
    });
};

// ==========================================
// REPORT SLICE
// ==========================================

const reportSlice = createSlice({
  name: "reports",

  initialState: createInitialState(),

  reducers: {
    clearReportState: () =>
      createInitialState(),

    clearSelectedReport: (state) => {
      state.details = {
        report: null,
        loading: false,
        error: null,
        requestId: null,
      };
    },
  },

  extraReducers: (builder) => {
    registerListReducers(
      builder,
      fetchDoctorReports,
      "doctorReports"
    );

    registerListReducers(
      builder,
      fetchPatientReports,
      "patientReports"
    );

    registerListReducers(
      builder,
      fetchReceivedReports,
      "receivedReports"
    );

    builder
      .addCase(
        fetchReportDetails.pending,
        (state, action) => {
          state.details.report = null;

          state.details.loading = true;

          state.details.error = null;

          state.details.requestId =
            action.meta.requestId;
        }
      )

      .addCase(
        fetchReportDetails.fulfilled,
        (state, action) => {
          if (
            state.details.requestId !==
            action.meta.requestId
          ) {
            return;
          }

          state.details.report =
            action.payload;

          state.details.loading = false;

          state.details.requestId = null;
        }
      )

      .addCase(
        fetchReportDetails.rejected,
        (state, action) => {
          if (
            state.details.requestId !==
            action.meta.requestId
          ) {
            return;
          }

          state.details.loading = false;

          state.details.requestId = null;

          state.details.report = null;

          state.details.error =
            action.meta.aborted
              ? null
              : action.payload ||
                action.error.message ||
                "Unable to retrieve report";
        }
      )

      // Clear report metadata when authentication
      // changes or the user logs out.

      .addMatcher(
        (action) =>
          [
            "auth/logout/fulfilled",
            "auth/logout/rejected",
            "auth/clearAuth",
            "auth/login/pending",
          ].includes(action.type),

        () => createInitialState()
      );
  },
});

export const {
  clearReportState,
  clearSelectedReport,
} = reportSlice.actions;

export default reportSlice.reducer;
