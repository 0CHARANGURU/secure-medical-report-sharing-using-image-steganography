import { configureStore,combineReducers } from "@reduxjs/toolkit";

import authReducer, {
    clearAuth
} from "./slices/authSlice.js";

import userReducer from "./slices/userSlice.js";

import api from "../services/api.js";

import relationshipReducer from "./slices/relationshipSlice.js";
import directoryReducer from "./slices/directorySlice.js";

import reportReducer from "./slices/reportSlice.js";
import reportRequestReducer
    from "./slices/reportRequestSlice.js";
import consentReducer from "./slices/consentSlice.js";
import emergencyReducer from "./slices/emergencySlice.js";
import accessRevocationReducer
    from "./slices/accessRevocationSlice.js";
import notificationReducer
    from "./slices/notificationSlice.js";

import auditReducer
    from "./slices/auditSlice.js";

import {
    createActivitySessionReducer
} from "./activitySessionReducer.js";


const combinedReducer = combineReducers({
    // Existing reducers
    auth: authReducer,
    users: userReducer,
    relationships: relationshipReducer,
    directory: directoryReducer,
    reports: reportReducer,
    reportRequests: reportRequestReducer,
    consents: consentReducer,
    emergencies: emergencyReducer,
    accessRevocation: accessRevocationReducer,
    // Phase 12 reducers
    notifications: notificationReducer,
    audit: auditReducer,
});

const rootReducer = createActivitySessionReducer(
    combinedReducer,
    notificationReducer,
    auditReducer
);

const store = configureStore({
    reducer: rootReducer,

    devTools: import.meta.env.DEV
});
// Handle expired or invalid authentication sessions

api.interceptors.response.use(

    response => response,

    error => {

        const status = error.response?.status;

        const url = error.config?.url;

        const isLoginRequest =
            url === "/auth/login";

        const isFirstLoginRequest =
            url === "/auth/first-login";

        if (

            status === 401 &&

            !isLoginRequest &&

            !isFirstLoginRequest &&

            store.getState().auth.isAuthenticated

        ) {

            store.dispatch(clearAuth());

        }

        return Promise.reject(error);

    }

);

export default store;