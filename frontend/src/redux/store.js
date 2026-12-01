import { configureStore } from "@reduxjs/toolkit";

import authReducer, {
    clearAuth
} from "./slices/authSlice.js";

import userReducer from "./slices/userSlice.js";

import api from "../services/api.js";

const store = configureStore({

    reducer: {
        auth: authReducer,
        users: userReducer
    },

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