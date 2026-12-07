import {
    createSlice,
    createAsyncThunk
} from "@reduxjs/toolkit";

import * as relationshipAPI from "../../services/relationshipService.js";

// ======================================================
// ERROR HANDLER
// ======================================================

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.message ||
    "Request failed";

// ======================================================
// ASYNC THUNK FACTORY
// ======================================================

const createRelationshipThunk = (name, service) =>
    createAsyncThunk(
        `relationships/${name}`,

        async (args, { rejectWithValue }) => {
            try {
                return await service(args);

            } catch (error) {
                return rejectWithValue(
                    getErrorMessage(error)
                );
            }
        }
    );

// ======================================================
// DOCTOR THUNKS
// ======================================================

export const sendRelationshipRequest =
    createRelationshipThunk(
        "sendRequest",
        relationshipAPI.sendRelationshipRequest
    );

export const fetchSentRequests =
    createRelationshipThunk(
        "fetchSent",
        relationshipAPI.getSentRequests
    );

export const fetchMyPatients =
    createRelationshipThunk(
        "fetchMyPatients",
        relationshipAPI.getMyPatients
    );

// ======================================================
// PATIENT THUNKS
// ======================================================

export const fetchReceivedRequests =
    createRelationshipThunk(
        "fetchReceived",
        relationshipAPI.getReceivedRequests
    );

export const approveRelationship =
    createRelationshipThunk(
        "approve",
        relationshipAPI.approveRelationship
    );

export const rejectRelationship =
    createRelationshipThunk(
        "reject",
        relationshipAPI.rejectRelationship
    );

export const revokeRelationship =
    createRelationshipThunk(
        "revoke",
        relationshipAPI.revokeRelationship
    );

export const fetchMyDoctors =
    createRelationshipThunk(
        "fetchMyDoctors",
        relationshipAPI.getMyDoctors
    );

// ======================================================
// INITIAL STATE
// ======================================================

const createListState = () => ({
    items: [],

    pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
    },

    loading: false,
    error: null,
    requestId: null
});

const createInitialState = () => ({
    sentRequests: createListState(),
    receivedRequests: createListState(),
    myPatients: createListState(),
    myDoctors: createListState(),

    actionLoading: false,
    actionError: null,
    actionRequestId: null
});

// ======================================================
// REUSABLE LIST REDUCERS
// ======================================================

const addListCases = (builder, thunk, key) => {
    builder
        .addCase(thunk.pending, (state, action) => {
            state[key].loading = true;
            state[key].error = null;
            state[key].requestId = action.meta.requestId;
        })

        .addCase(thunk.fulfilled, (state, action) => {
            if (
                state[key].requestId !==
                action.meta.requestId
            ) {
                return;
            }

            state[key].loading = false;
            state[key].items = action.payload.data ?? [];

            state[key].pagination =
                action.payload.pagination ??
                createListState().pagination;

            state[key].requestId = null;
        })

        .addCase(thunk.rejected, (state, action) => {
            if (
                state[key].requestId !==
                action.meta.requestId
            ) {
                return;
            }

            state[key].loading = false;

            state[key].error = action.meta.aborted
                ? null
                : action.payload ||
                  action.error.message ||
                  "Request failed";

            state[key].requestId = null;
        });
};

// ======================================================
// REUSABLE MUTATION REDUCERS
// ======================================================

const addActionCases = (builder, thunk) => {
    builder
        .addCase(thunk.pending, (state, action) => {
            state.actionLoading = true;
            state.actionError = null;
            state.actionRequestId = action.meta.requestId;
        })

        .addCase(thunk.fulfilled, (state, action) => {
            if (
                state.actionRequestId !==
                action.meta.requestId
            ) {
                return;
            }

            state.actionLoading = false;
            state.actionError = null;
            state.actionRequestId = null;
        })

        .addCase(thunk.rejected, (state, action) => {
            if (
                state.actionRequestId !==
                action.meta.requestId
            ) {
                return;
            }

            state.actionLoading = false;

            state.actionError = action.meta.aborted
                ? null
                : action.payload ||
                  action.error.message ||
                  "Request failed";

            state.actionRequestId = null;
        });
};

// ======================================================
// SLICE
// ======================================================

const relationshipSlice = createSlice({
    name: "relationships",

    initialState: createInitialState(),

    reducers: {
        clearRelationshipState: () => {
            return createInitialState();
        },

        clearRelationshipError: (state) => {
            state.actionError = null;
        }
    },

    extraReducers: (builder) => {
        addListCases(
            builder,
            fetchSentRequests,
            "sentRequests"
        );

        addListCases(
            builder,
            fetchReceivedRequests,
            "receivedRequests"
        );

        addListCases(
            builder,
            fetchMyPatients,
            "myPatients"
        );

        addListCases(
            builder,
            fetchMyDoctors,
            "myDoctors"
        );

        addActionCases(
            builder,
            sendRelationshipRequest
        );

        addActionCases(
            builder,
            approveRelationship
        );

        addActionCases(
            builder,
            rejectRelationship
        );

        addActionCases(
            builder,
            revokeRelationship
        );
    }
});

export const {
    clearRelationshipState,
    clearRelationshipError
} = relationshipSlice.actions;

export default relationshipSlice.reducer;