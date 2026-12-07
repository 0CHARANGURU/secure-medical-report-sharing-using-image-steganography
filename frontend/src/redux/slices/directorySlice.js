import {
    createSlice,
    createAsyncThunk
} from "@reduxjs/toolkit";

import * as directoryAPI from "../../services/directoryService.js";

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.message ||
    "Request failed";

// ======================================================
// 1. SEARCH PATIENT
// ======================================================

export const searchPatient = createAsyncThunk(
    "directory/searchPatient",

    async (patientCode, { rejectWithValue }) => {
        try {
            return await directoryAPI.searchPatientById(
                patientCode
            );

        } catch (error) {
            return rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);

// ======================================================
// 2. FETCH DOCTOR DIRECTORY
// ======================================================

export const fetchDoctorDirectory = createAsyncThunk(
    "directory/fetchDoctors",

    async (params, { rejectWithValue }) => {
        try {
            return await directoryAPI.getDoctorDirectory(
                params
            );

        } catch (error) {
            return rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);

// ======================================================
// INITIAL STATE
// ======================================================

const createInitialState = () => ({
    patientSearch: {
        patient: null,
        loading: false,
        error: null,
        requestId: null
    },

    doctorDirectory: {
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
    }
});

// ======================================================
// SLICE
// ======================================================

const directorySlice = createSlice({
    name: "directory",

    initialState: createInitialState(),

    reducers: {
        clearPatientSearch: (state) => {
            state.patientSearch =
                createInitialState().patientSearch;
        },

        clearDirectoryState: () => {
            return createInitialState();
        },

        updatePatientRelationship: (state, action) => {
            const patient = state.patientSearch.patient;

            if (
                patient &&
                patient._id === action.payload.patientId
            ) {
                patient.relationship =
                    action.payload.relationship;
            }
        }
    },

    extraReducers: (builder) => {
        builder

            // SEARCH PATIENT
            .addCase(searchPatient.pending, (state, action) => {
                state.patientSearch.loading = true;
                state.patientSearch.patient = null;
                state.patientSearch.error = null;

                state.patientSearch.requestId =
                    action.meta.requestId;
            })

            .addCase(searchPatient.fulfilled, (state, action) => {
                if (
                    state.patientSearch.requestId !==
                    action.meta.requestId
                ) {
                    return;
                }

                state.patientSearch.loading = false;

                state.patientSearch.patient =
                    action.payload.data;

                state.patientSearch.requestId = null;
            })

            .addCase(searchPatient.rejected, (state, action) => {
                if (
                    state.patientSearch.requestId !==
                    action.meta.requestId
                ) {
                    return;
                }

                state.patientSearch.loading = false;
                state.patientSearch.patient = null;

                state.patientSearch.error = action.meta.aborted
                    ? null
                    : action.payload ||
                      action.error.message ||
                      "Patient search failed";

                state.patientSearch.requestId = null;
            })

            // DOCTOR DIRECTORY
            .addCase(
                fetchDoctorDirectory.pending,
                (state, action) => {
                    state.doctorDirectory.loading = true;
                    state.doctorDirectory.error = null;

                    state.doctorDirectory.requestId =
                        action.meta.requestId;
                }
            )

            .addCase(
                fetchDoctorDirectory.fulfilled,
                (state, action) => {
                    if (
                        state.doctorDirectory.requestId !==
                        action.meta.requestId
                    ) {
                        return;
                    }

                    state.doctorDirectory.loading = false;

                    state.doctorDirectory.items =
                        action.payload.data ?? [];

                    state.doctorDirectory.pagination =
                        action.payload.pagination ??
                        createInitialState()
                            .doctorDirectory.pagination;

                    state.doctorDirectory.requestId = null;
                }
            )

            .addCase(
                fetchDoctorDirectory.rejected,
                (state, action) => {
                    if (
                        state.doctorDirectory.requestId !==
                        action.meta.requestId
                    ) {
                        return;
                    }

                    state.doctorDirectory.loading = false;

                    state.doctorDirectory.error =
                        action.meta.aborted
                            ? null
                            : action.payload ||
                              action.error.message ||
                              "Directory request failed";

                    state.doctorDirectory.requestId = null;
                }
            );
    }
});

export const {
    clearPatientSearch,
    clearDirectoryState,
    updatePatientRelationship
} = directorySlice.actions;

export default directorySlice.reducer;