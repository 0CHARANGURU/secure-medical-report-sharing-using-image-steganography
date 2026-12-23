import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  getPendingConsentsAPI, getConsentHistoryAPI, getConsentDetailsAPI,
  approveConsentAPI, denyConsentAPI, getSharedReportsAPI,
  getSharedReportDetailsAPI, getConsentError,
} from "../../services/consentService.js";

const readList = (name, api) => createAsyncThunk(
  "consents/" + name,
  async (args, { signal, rejectWithValue }) => {
    try {
      const res = await api({ ...args, signal });
      if (!Array.isArray(res.data)) throw new Error("Invalid list response");
      return { data: res.data, pagination: res.pagination };
    } catch (error) { return rejectWithValue(await getConsentError(error)); }
  },
);
const readDetail = (name, api) => createAsyncThunk(
  "consents/" + name,
  async (requestId, { signal, rejectWithValue }) => {
    try {
      const res = await api(requestId, signal);
      if (!res.data?._id) throw new Error("Invalid detail response");
      return res.data;
    } catch (error) { return rejectWithValue(await getConsentError(error)); }
  },
);

export const fetchPendingConsents = readList("pending", getPendingConsentsAPI);
export const fetchConsentHistory = readList("history", getConsentHistoryAPI);
export const fetchSharedReports = readList("shared", getSharedReportsAPI);
export const fetchConsentDetails = readDetail("patientDetail", getConsentDetailsAPI);
export const fetchSharedReportDetails = readDetail("doctorDetail", getSharedReportDetailsAPI);

export const decideConsent = createAsyncThunk(
  "consents/decide",
  async ({ requestId, decision, message }, { signal, rejectWithValue }) => {
    try {
      if (!["approve", "deny"].includes(decision)) throw new Error("Invalid decision");
      const fn = decision === "approve" ? approveConsentAPI : denyConsentAPI;
      const res = await fn(requestId, message, signal);
      if (!res.data?._id) throw new Error("Invalid decision response");
      return res.data;
    } catch (error) { return rejectWithValue(await getConsentError(error)); }
  },
);

const listState = () => ({
  data: [], pagination: null, loading: false, error: null,
  requestId: null, key: null,
});
const detailState = () => ({
  data: null, loading: false, error: null, requestId: null, key: null,
});
const initialState = () => ({
  pending: listState(), history: listState(), shared: listState(),
  patientDetail: detailState(), doctorDetail: detailState(),
  decision: { loading: false, error: null, requestId: null, key: null },
});
export const consentPageKey = ({ page = 1, limit = 10 } = {}) => page + ":" + limit;

// The latest thunk only may update its state slot. Resetting on logout
// invalidates any outstanding request IDs, including late completions.
const bindRead = (builder, thunk, slot, isList) => {
  builder.addCase(thunk.pending, (state, action) => {
    state[slot] = {
      ...(isList ? listState() : detailState()),
      key: isList ? consentPageKey(action.meta.arg) : action.meta.arg,
      requestId: action.meta.requestId,
      loading: true,
    };
  });
  builder.addCase(thunk.fulfilled, (state, action) => {
    const target = state[slot];
    if (target.requestId !== action.meta.requestId) return;
    target.loading = false;
    target.requestId = null;
    target.data = isList ? action.payload.data : action.payload;
    if (isList) target.pagination = action.payload.pagination;
  });
  builder.addCase(thunk.rejected, (state, action) => {
    const target = state[slot];
    if (target.requestId !== action.meta.requestId) return;
    target.loading = false;
    target.requestId = null;
    target.error = action.meta.aborted ? null : action.payload || "Request failed";
  });
};

const slice = createSlice({
  name: "consents",
  initialState: initialState(),
  reducers: {
    clearConsentState: () => initialState(),
  },
  extraReducers: (builder) => {
    bindRead(builder, fetchPendingConsents, "pending", true);
    bindRead(builder, fetchConsentHistory, "history", true);
    bindRead(builder, fetchSharedReports, "shared", true);
    bindRead(builder, fetchConsentDetails, "patientDetail", false);
    bindRead(builder, fetchSharedReportDetails, "doctorDetail", false);

    builder.addCase(decideConsent.pending, (state, action) => {
      state.decision = { loading: true, error: null,
        requestId: action.meta.requestId, key: action.meta.arg.requestId };
    });
    builder.addCase(decideConsent.fulfilled, (state, action) => {
      if (state.decision.requestId !== action.meta.requestId) return;
      state.decision = { loading: false, error: null, requestId: null, key: null };
      // Clear cached lists; refreshed when the user returns to a list.
      state.pending = listState();
      state.history = listState();
      // Invalidate any stale detail read started before the decision.
      if (state.patientDetail.key === action.meta.arg.requestId) {
        const previous = state.patientDetail.data;
        state.patientDetail = {
          ...detailState(),
          key: action.meta.arg.requestId,
          data: { ...previous, ...action.payload,
            report: action.payload.report ?? previous?.report ?? null },
        };
      }
    });
    builder.addCase(decideConsent.rejected, (state, action) => {
      if (state.decision.requestId !== action.meta.requestId) return;
      state.decision = { loading: false, requestId: null,
        key: action.meta.arg.requestId,
        error: action.meta.aborted ? null : action.payload || "Decision failed" };
    });

    // Existing auth thunk action names. Also explicitly dispatch clearConsentState on logout.
    for (const type of ["auth/logout/pending", "auth/logout/fulfilled",
      "auth/login/pending", "auth/clearAuth"]) {
      builder.addCase(type, () => initialState());
    }
  },
});

export const { clearConsentState } = slice.actions;
export default slice.reducer;