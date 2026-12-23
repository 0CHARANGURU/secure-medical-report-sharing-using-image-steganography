import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  getEmergencyHistoryAPI, getEmergencyNotificationsAPI, getEmergencyDetailsAPI,
  markEmergencyReadAPI, cancelEmergencyAccessAPI, getEmergencyError,
} from "../../services/emergencyService.js";

const makeThunk = (name, fn) => createAsyncThunk("emergencies/" + name,
  async (arg, { signal, rejectWithValue }) => {
    try { return await fn(arg, signal); }
    catch (err) { return rejectWithValue(await getEmergencyError(err)); }
  });

const list = (api) => async (arg, signal) => {
  const res = await api({ ...arg, signal });
  if (!Array.isArray(res.data) || !res.pagination) throw new Error("Invalid list response");
  return { data: res.data, pagination: res.pagination };
};
const detail = async (api, requestId, signal) => {
  const res = await api(requestId, signal);
  if (!res.data?._id) throw new Error("Invalid emergency detail response");
  return res.data;
};

export const fetchEmergencyHistory = makeThunk("history", list(getEmergencyHistoryAPI));
export const fetchEmergencyNotifications = makeThunk("notifications", list(getEmergencyNotificationsAPI));
export const fetchEmergencyDetails = makeThunk("details", (id, signal) => detail(getEmergencyDetailsAPI, id, signal));
export const fetchEmergencyUnreadCount = makeThunk("unreadCount", async (_, signal) => {
  const res = await getEmergencyNotificationsAPI({ page: 1, limit: 1, signal });
  if (!Number.isSafeInteger(res.pagination?.total) || res.pagination.total < 0) throw new Error("Invalid notification count");
  return res.pagination.total;
});
export const markEmergencyRead = makeThunk("read", (id, signal) => detail(markEmergencyReadAPI, id, signal));
export const cancelEmergency = makeThunk("cancel", async (arg, signal) => {
  const res = await cancelEmergencyAccessAPI({ ...arg, signal });
  if (!res.data?._id) throw new Error("Invalid cancellation response");
  return res.data;
});

const slot = (data = null) => ({ data, pagination: null, loading: false, error: null, requestId: null, key: null });
const initial = () => ({
  history: slot([]), notifications: slot([]), detail: slot(),
  unreadCount: slot(), mutation: slot(),
});
const key = (arg) => typeof arg === "string" ? arg : arg?.requestId || String(arg?.page ?? 1);
const bind = (builder, thunk, name, isList = false) => {
  builder.addCase(thunk.pending, (state, action) => {
    // Count polling keeps the previous value while refreshing.
    state[name] = { ...slot(name === "unreadCount" ? state[name].data : isList ? [] : null),
      loading: true, requestId: action.meta.requestId, key: key(action.meta.arg) };
  });
  builder.addCase(thunk.fulfilled, (state, action) => {
    const current = state[name];
    if (current.requestId !== action.meta.requestId) return;
    current.loading = false; current.requestId = null;
    current.data = isList ? action.payload.data : action.payload;
    if (isList) current.pagination = action.payload.pagination;
  });
  builder.addCase(thunk.rejected, (state, action) => {
    const current = state[name];
    if (current.requestId !== action.meta.requestId) return;
    current.loading = false; current.requestId = null;
    current.error = action.meta.aborted ? null : action.payload || "Request failed";
  });
};

const slice = createSlice({
  name: "emergencies",
  initialState: initial(),
  reducers: { clearEmergencyState: () => initial() },
  extraReducers: builder => {
    bind(builder, fetchEmergencyHistory, "history", true);
    bind(builder, fetchEmergencyNotifications, "notifications", true);
    bind(builder, fetchEmergencyDetails, "detail");
    bind(builder, fetchEmergencyUnreadCount, "unreadCount");

    for (const thunk of [markEmergencyRead, cancelEmergency]) {
      builder.addCase(thunk.pending, (state, action) => {
        state.mutation = { ...slot(), loading: true,
          requestId: action.meta.requestId, key: key(action.meta.arg) };
      });
      builder.addCase(thunk.fulfilled, (state, action) => {
        if (state.mutation.requestId !== action.meta.requestId) return;
        state.mutation = slot();
        const updated = action.payload;
        if (state.detail.key === String(updated._id)) {
          state.detail = { ...slot(updated), key: String(updated._id) };
        }
        // Invalidate list requests that predate mutation.
        state.history = slot([]);
        state.notifications = slot([]);
        state.unreadCount = slot();
      });
      builder.addCase(thunk.rejected, (state, action) => {
        if (state.mutation.requestId !== action.meta.requestId) return;
        state.mutation = { ...slot(), key: key(action.meta.arg),
          error: action.meta.aborted ? null : action.payload || "Action failed" };
      });
    }
    for (const type of ["auth/logout/pending", "auth/logout/fulfilled",
      "auth/login/pending", "auth/loginUser/pending", "auth/logoutUser/pending",
      "auth/clearAuth"]) builder.addCase(type, () => initial());
  },
});

export const { clearEmergencyState } = slice.actions;
export default slice.reducer;