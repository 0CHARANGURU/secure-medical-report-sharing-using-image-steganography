import {
    createSlice,
    createAsyncThunk
} from "@reduxjs/toolkit";

import {
    loginAPI,
    logoutAPI,
    getMeAPI,
    firstLoginAPI
} from "../../services/authService.js";

// Initial state

const initialState = {
    user: null,
    isAuthenticated: false,
    initialized: false,
    loading: false,
    error: null
};

const getErrorMessage = (error, fallback) => {
    return error.response?.data?.message || fallback;
};

// Login

export const loginUser = createAsyncThunk(
    "auth/login",

    async (credentials, { rejectWithValue }) => {

        try {

            const data = await loginAPI(credentials);

            return data.user;

        } catch (error) {

            return rejectWithValue(
                getErrorMessage(error, "Login failed")
            );

        }

    }
);

// Check existing authentication

export const checkAuth = createAsyncThunk(
    "auth/checkAuth",

    async (_, { rejectWithValue }) => {

        try {

            const data = await getMeAPI();

            return data.user;

        } catch (error) {

            return rejectWithValue(
                getErrorMessage(error, "Session unavailable")
            );

        }

    }
);

// Logout

export const logoutUser = createAsyncThunk(
    "auth/logout",

    async (_, { rejectWithValue }) => {

        try {

            await logoutAPI();

            return true;

        } catch (error) {

            // An expired session is already unauthenticated
            if (error.response?.status === 401) {
                return true;
            }

            return rejectWithValue(
                getErrorMessage(error, "Logout failed")
            );

        }

    }
);

// Change initial password

export const changeInitialPassword = createAsyncThunk(
    "auth/firstLogin",

    async (passwords, { rejectWithValue }) => {

        try {

            const data = await firstLoginAPI(passwords);

            return data.user;

        } catch (error) {

            return rejectWithValue(
                getErrorMessage(
                    error,
                    "Password change failed"
                )
            );

        }

    }
);

// Authentication slice

const authSlice = createSlice({

    name: "auth",

    initialState,

    reducers: {

        clearError: (state) => {
            state.error = null;
        },

        clearAuth: (state) => {
            state.user = null;
            state.isAuthenticated = false;
            state.initialized = true;
            state.loading = false;
            state.error = null;
        }

    },

    extraReducers: (builder) => {

        builder

            // LOGIN

            .addCase(loginUser.pending, (state) => {

                state.loading = true;
                state.error = null;

            })

            .addCase(loginUser.fulfilled, (state, action) => {

                state.loading = false;
                state.user = action.payload;
                state.isAuthenticated = true;
                state.initialized = true;

            })

            .addCase(loginUser.rejected, (state, action) => {

                state.loading = false;
                state.user = null;
                state.isAuthenticated = false;
                state.error = action.payload;

            })

            // CHECK AUTHENTICATION

            .addCase(checkAuth.pending, (state) => {

                state.initialized = false;

            })

            .addCase(checkAuth.fulfilled, (state, action) => {

                state.user = action.payload;
                state.isAuthenticated = true;
                state.initialized = true;

            })

            .addCase(checkAuth.rejected, (state) => {

                state.user = null;
                state.isAuthenticated = false;
                state.initialized = true;

            })

            // LOGOUT

            .addCase(logoutUser.pending, (state) => {

                state.loading = true;
                state.error = null;

            })

            .addCase(logoutUser.fulfilled, (state) => {

                state.loading = false;
                state.user = null;
                state.isAuthenticated = false;
                state.initialized = true;

            })

            .addCase(logoutUser.rejected, (state, action) => {

                state.loading = false;
                state.error = action.payload;

            })

            // FIRST LOGIN PASSWORD CHANGE

            .addCase(
                changeInitialPassword.pending,
                (state) => {

                    state.loading = true;
                    state.error = null;

                }
            )

            .addCase(
                changeInitialPassword.fulfilled,
                (state, action) => {

                    state.loading = false;
                    state.user = action.payload;
                    state.isAuthenticated = true;

                }
            )

            .addCase(
                changeInitialPassword.rejected,
                (state, action) => {

                    state.loading = false;
                    state.error = action.payload;

                }
            );

    }

});

export const {
    clearError,
    clearAuth
} = authSlice.actions;

export default authSlice.reducer;