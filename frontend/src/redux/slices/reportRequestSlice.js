import { createSlice, createAsyncThunk, isAnyOf } from "@reduxjs/toolkit";

import * as requestService from "../../services/reportRequestService.js";

import { getRequestError } from "../../utils/reportRequestAdapter.js";

import { logoutUser } from "./authSlice.js";
// ==========================================
// ASYNC THUNK HELPER
// ==========================================

const createRequestThunk = (name, operation, fallback) => {
  return createAsyncThunk(
    `reportRequests/${name}`,

    async (arg, thunkAPI) => {
      const { rejectWithValue, signal } = thunkAPI;

      try {
        const response = await operation(arg, signal);

        if (response?.success === false) {
          return rejectWithValue(response.message || fallback);
        }

        return response;
      } catch (error) {
        return rejectWithValue(getRequestError(error, fallback));
      }
    },
  );
};

// ==========================================
// ASYNC THUNKS
// ==========================================

export const createReportRequest = createRequestThunk(
  "create",

  (data, signal) => requestService.createReportRequestAPI(data, signal),

  "Unable to create report request",
);

export const fetchSentReportRequests = createRequestThunk(
  "fetchSent",

  (params, signal) => requestService.getSentReportRequestsAPI(params, signal),

  "Unable to fetch sent requests",
);

export const fetchReceivedReportRequests = createRequestThunk(
  "fetchReceived",

  (params, signal) =>
    requestService.getReceivedReportRequestsAPI(params, signal),

  "Unable to fetch received requests",
);

export const fetchReportRequestDetails = createRequestThunk(
  "fetchDetails",

  (requestId, signal) =>
    requestService.getReportRequestDetailsAPI(requestId, signal),

  "Unable to fetch request details",
);

export const fetchEligibleReports = createRequestThunk(
  "fetchEligibleReports",

  (requestId, signal) =>
    requestService.getEligibleReportsAPI(requestId, signal),

  "Unable to fetch eligible reports",
);

export const acceptReportRequest = createRequestThunk(
  "accept",

  ({ requestId, data }, signal) =>
    requestService.acceptReportRequestAPI(requestId, data, signal),

  "Unable to accept report request",
);

export const rejectReportRequest = createRequestThunk(
  "reject",

  ({ requestId, data }, signal) =>
    requestService.rejectReportRequestAPI(requestId, data, signal),

  "Unable to reject report request",
);

export const cancelReportRequest = createRequestThunk(
  "cancel",

  (requestId, signal) =>
    requestService.cancelReportRequestAPI(requestId, signal),

  "Unable to cancel report request",
);

// ==========================================
// INITIAL STATE HELPERS
// ==========================================

const defaultPagination = () => ({
  total: 0,

  page: 1,

  limit: 10,

  totalPages: 0,
});

const createAsyncState = (data = null) => ({
  data,

  loading: false,

  error: null,

  requestId: null,
});

const createListState = () => ({
  ...createAsyncState([]),

  pagination: defaultPagination(),
});

const createInitialState = () => ({
  sent: createListState(),

  received: createListState(),

  details: createAsyncState(),

  eligibleReports: createAsyncState([]),

  create: createAsyncState(),

  action: createAsyncState(),
});

// ==========================================
// REDUCER HELPERS
// ==========================================

const startOperation = (state, action) => {
  state.loading = true;

  state.error = null;

  state.requestId = action.meta.requestId;
};

const finishOperation = (state) => {
  state.loading = false;

  state.requestId = null;
};

const failOperation = (state, action) => {
  // Ignore outdated or cancelled operations

  if (state.requestId !== action.meta.requestId) {
    return;
  }

  finishOperation(state);

  if (!action.meta.aborted) {
    state.error = action.payload || action.error?.message || "Request failed";
  }
};

// ==========================================
// UPDATE EXISTING REQUEST IN REDUX
// ==========================================

const synchronizeRequest = (state, updatedRequest) => {
  if (!updatedRequest?._id) {
    return;
  }

  const id = String(updatedRequest._id);

  if (String(state.details.data?._id) === id) {
    state.details.data = updatedRequest;
  }

  for (const key of ["sent", "received"]) {
    const index = state[key].data.findIndex((item) => String(item._id) === id);

    if (index !== -1) {
      state[key].data[index] = updatedRequest;
    }
  }
};

// ==========================================
// REGISTER READ OPERATIONS
// ==========================================

const registerReadOperation = (builder, thunk, key, isList = false) => {
  builder

    .addCase(thunk.pending, (state, action) => {
      startOperation(state[key], action);

      state[key].data = isList || key === "eligibleReports" ? [] : null;

      if (isList) {
        state[key].pagination = defaultPagination();
      }
    })

    .addCase(thunk.fulfilled, (state, action) => {
      if (state[key].requestId !== action.meta.requestId) {
        return;
      }

      finishOperation(state[key]);

      state[key].data =
        action.payload.data ??
        (isList || key === "eligibleReports" ? [] : null);

      if (isList) {
        state[key].pagination =
          action.payload.pagination || defaultPagination();
      }
    })

    .addCase(thunk.rejected, (state, action) => {
      failOperation(state[key], action);
    });
};

// ==========================================
// REDUX SLICE
// ==========================================

const reportRequestSlice = createSlice({
  name: "reportRequests",

  initialState: createInitialState(),

  reducers: {
    clearReportRequestState: () => createInitialState(),

    clearReportRequestDetails: (state) => {
      state.details = createAsyncState();
    },

    clearEligibleReports: (state) => {
      state.eligibleReports = createAsyncState([]);
    },

    clearReportRequestErrors: (state) => {
      for (const key of Object.keys(state)) {
        state[key].error = null;
      }
    },
  },

  extraReducers: (builder) => {
    // Read operations

    registerReadOperation(
      builder,

      fetchSentReportRequests,

      "sent",

      true,
    );

    registerReadOperation(
      builder,

      fetchReceivedReportRequests,

      "received",

      true,
    );

    registerReadOperation(
      builder,

      fetchReportRequestDetails,

      "details",
    );

    registerReadOperation(
      builder,

      fetchEligibleReports,

      "eligibleReports",
    );

    // Create operation

    builder

      .addCase(createReportRequest.pending, (state, action) => {
        startOperation(state.create, action);

        state.create.data = null;
      })

      .addCase(createReportRequest.fulfilled, (state, action) => {
        if (state.create.requestId !== action.meta.requestId) {
          return;
        }

        finishOperation(state.create);

        state.create.data = action.payload.data;
      })

      .addCase(createReportRequest.rejected, (state, action) => {
        failOperation(state.create, action);
      });
    builder.addCase(
      logoutUser.fulfilled,

      () => createInitialState(),
    );
    // Common accept, reject and cancel operations

    builder

      .addMatcher(
        isAnyOf(
          acceptReportRequest.pending,

          rejectReportRequest.pending,

          cancelReportRequest.pending,
        ),

        (state, action) => {
          startOperation(state.action, action);

          state.action.data = null;
        },
      )

      .addMatcher(
        isAnyOf(
          acceptReportRequest.fulfilled,

          rejectReportRequest.fulfilled,

          cancelReportRequest.fulfilled,
        ),

        (state, action) => {
          if (state.action.requestId !== action.meta.requestId) {
            return;
          }

          finishOperation(state.action);

          state.action.data = action.payload.data;

          synchronizeRequest(
            state,

            action.payload.data,
          );
        },
      )

      .addMatcher(
        isAnyOf(
          acceptReportRequest.rejected,

          rejectReportRequest.rejected,

          cancelReportRequest.rejected,
        ),

        (state, action) => {
          failOperation(state.action, action);
        },
      );
  },
});

export const {
  clearReportRequestState,

  clearReportRequestDetails,

  clearEligibleReports,

  clearReportRequestErrors,
} = reportRequestSlice.actions;

export default reportRequestSlice.reducer;
