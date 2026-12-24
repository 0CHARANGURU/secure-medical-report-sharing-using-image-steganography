import {
    createAsyncThunk,
    createSlice
} from "@reduxjs/toolkit";

import {
    activityIdentity
} from "../../constants/activityConstants.js";

import {
    listAuditLogsAPI
} from "../../services/auditService.js";

// Fetch audit history.

export const fetchAuditLogs = createAsyncThunk(
    "audit/list",

    async (
        { role, params },
        { signal, rejectWithValue }
    ) => {
        try {
            return await listAuditLogsAPI(
                role,
                params,
                signal
            );
        } catch (error) {
            return rejectWithValue(
                error?.response?.data?.message ||
                error?.message ||
                "Could not load activity history"
            );
        }
    },

    {
        condition: ({ role }, { getState }) => {
            const auth = getState().auth;

            return (
                Boolean(activityIdentity(auth)) &&
                auth.user.role === role
            );
        }
    }
);

// Initial state.

const initialState = () => ({
    items: [],
    pagination: null,
    loading: false,
    error: null,
    requestId: null,
    queryKey: null
});

// Audit slice.

const auditSlice = createSlice({
    name: "audit",

    initialState: initialState(),

    reducers: {
        clearAuditState: () => initialState()
    },

    extraReducers: (builder) => {
        builder

            .addCase(
                fetchAuditLogs.pending,
                (state, action) => ({
                    ...initialState(),

                    loading: true,

                    requestId: action.meta.requestId,

                    queryKey: JSON.stringify(action.meta.arg)
                })
            )

            .addCase(
                fetchAuditLogs.fulfilled,
                (state, action) => {
                    if (
                        state.requestId !== action.meta.requestId
                    ) {
                        return;
                    }

                    state.loading = false;
                    state.requestId = null;

                    state.items = action.payload.logs;

                    state.pagination =
                        action.payload.pagination;
                }
            )

            .addCase(
                fetchAuditLogs.rejected,
                (state, action) => {
                    if (
                        state.requestId !== action.meta.requestId
                    ) {
                        return;
                    }

                    state.loading = false;
                    state.requestId = null;

                    if (!action.meta.aborted) {
                        state.error =
                            action.payload ||
                            "Could not load activity history";
                    }
                }
            );
    }
});

export const {
    clearAuditState
} = auditSlice.actions;

export default auditSlice.reducer;