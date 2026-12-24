import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  getPatientAccessGrantsAPI, revokePatientAccessAPI, getAccessRevocationError,
} from "../../services/patientAccessRevocationAPI.js";

const sessionOwner = state => {
  const user = state.auth?.user;
  return user?.role === "patient" ? String(user._id ?? user.id ?? "") : "";
};
const validOwner = (arg, state) =>
  Boolean(arg?.ownerId && arg.ownerId === sessionOwner(state));

export const fetchPatientAccessGrants = createAsyncThunk(
  "accessRevocation/list",
  async ({ page, limit }, { signal, rejectWithValue }) => {
    try { return await getPatientAccessGrantsAPI({ page, limit, signal }); }
    catch (err) { return rejectWithValue(getAccessRevocationError(err)); }
  },
  { condition: (arg, { getState }) => validOwner(arg, getState()) },
);

export const revokePatientAccess = createAsyncThunk(
  "accessRevocation/revoke",
  async (arg, { signal, rejectWithValue }) => {
    try { return await revokePatientAccessAPI({ ...arg, signal }); }
    catch (err) { return rejectWithValue(getAccessRevocationError(err)); }
  },
  { condition: (arg, { getState }) => {
    const state = getState();
    return validOwner(arg, state) && state.accessRevocation?.ownerId === arg.ownerId
      && !state.accessRevocation.mutation.loading;
  } },
);

const listSlot = () => ({
  data: [], pagination: null, loading: false, error: null, requestId: null, page: null, limit: null,
});
const mutationSlot = () => ({ loading: false, error: null, requestId: null });
const initialState = () => ({
  ownerId: null, list: listSlot(), mutation: mutationSlot(),
});

const accessRevocationSlice = createSlice({
  name: "accessRevocation",
  initialState: initialState(),
  reducers: { clearAccessRevocationState: () => initialState() },
  extraReducers: builder => {
    builder
      .addCase(fetchPatientAccessGrants.pending, (state, action) => {
        const { ownerId, page, limit } = action.meta.arg;
        if (state.ownerId !== ownerId) {
          state.ownerId = ownerId;
          state.mutation = mutationSlot();
        }
        // Never display data from a different page or authenticated patient.
        state.list = { ...listSlot(), loading: true, page, limit,
          requestId: action.meta.requestId };
      })
      .addCase(fetchPatientAccessGrants.fulfilled, (state, action) => {
        if (state.ownerId !== action.meta.arg.ownerId ||
            state.list.requestId !== action.meta.requestId) return;
        state.list.loading = false;
        state.list.requestId = null;
        state.list.data = action.payload.requests;
        state.list.pagination = action.payload.pagination;
      })
      .addCase(fetchPatientAccessGrants.rejected, (state, action) => {
        if (state.ownerId !== action.meta.arg.ownerId ||
            state.list.requestId !== action.meta.requestId) return;
        state.list.loading = false;
        state.list.requestId = null;
        state.list.error = action.meta.aborted ? null : action.payload || "Access history unavailable";
      })
      .addCase(revokePatientAccess.pending, (state, action) => {
        if (state.ownerId !== action.meta.arg.ownerId) return;
        state.mutation = { ...mutationSlot(), loading: true, requestId: action.meta.requestId };
        // Ignore any list result started before the revocation.
        state.list.requestId = null;
        state.list.loading = false;
      })
      .addCase(revokePatientAccess.fulfilled, (state, action) => {
        if (state.ownerId !== action.meta.arg.ownerId ||
            state.mutation.requestId !== action.meta.requestId) return;
        state.mutation = mutationSlot();
        state.list = listSlot(); // authoritative history reload after mutation
      })
      .addCase(revokePatientAccess.rejected, (state, action) => {
        if (state.ownerId !== action.meta.arg.ownerId ||
            state.mutation.requestId !== action.meta.requestId) return;
        state.mutation = { ...mutationSlot(), error: action.payload || "Revocation result not confirmed" };
        state.list = listSlot();
      });

    // Match the existing auth action names; also clear explicitly in logout handler.
    for (const type of [
      "auth/login/pending", "auth/loginUser/pending",
      "auth/logout/pending", "auth/logout/fulfilled",
      "auth/logoutUser/pending", "auth/logoutUser/fulfilled", "auth/clearAuth",
    ]) builder.addCase(type, () => initialState());
  },
});

export const { clearAccessRevocationState } = accessRevocationSlice.actions;
export default accessRevocationSlice.reducer;