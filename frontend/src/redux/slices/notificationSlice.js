import {
    createAsyncThunk,
    createSlice
} from "@reduxjs/toolkit";

import {
    activityIdentity
} from "../../constants/activityConstants.js";

import {
    listNotificationsAPI,
    getNotificationUnreadCountAPI,
    markNotificationReadAPI,
    markAllNotificationsReadAPI
} from "../../services/notificationService.js";

// Common error handler.

const errorMessage = (error, fallback) =>
    error?.response?.data?.message ||
    error?.message ||
    fallback;

// Verify authenticated account.

const canFetch = (_, { getState }) =>
    Boolean(activityIdentity(getState().auth));

// Fetch notifications.

export const fetchNotifications = createAsyncThunk(
    "notifications/list",

    async (params, { signal, rejectWithValue }) => {
        try {
            return await listNotificationsAPI(
                params,
                signal
            );
        } catch (error) {
            return rejectWithValue(
                errorMessage(
                    error,
                    "Could not load notifications"
                )
            );
        }
    },

    {
        condition: canFetch
    }
);

// Fetch unread count.

export const fetchNotificationUnreadCount = createAsyncThunk(
    "notifications/count",

    async (_, { signal, rejectWithValue }) => {
        try {
            return await getNotificationUnreadCountAPI(signal);
        } catch (error) {
            return rejectWithValue(
                errorMessage(
                    error,
                    "Could not load unread count"
                )
            );
        }
    },

    {
        condition: canFetch
    }
);

// Mark one or all notifications as read.

export const updateNotificationRead = createAsyncThunk(
    "notifications/markRead",

    async (
        { id, all = false },
        { signal, rejectWithValue }
    ) => {
        try {
            return all
                ? await markAllNotificationsReadAPI(signal)
                : await markNotificationReadAPI(id, signal);
        } catch (error) {
            return rejectWithValue(
                errorMessage(
                    error,
                    "Could not update notification"
                )
            );
        }
    },

    {
        condition: (_, { getState }) =>
            Boolean(activityIdentity(getState().auth)) &&
            !getState().notifications.mutation.loading
    }
);

// Initial states.

const emptyRequest = () => ({
    loading: false,
    error: null,
    requestId: null
});

const initialState = () => ({
    list: {
        ...emptyRequest(),
        items: [],
        pagination: null,
        queryKey: null
    },

    count: {
        ...emptyRequest(),
        data: null
    },

    mutation: {
        ...emptyRequest(),
        target: null
    },

    revision: 0
});

// Request helpers.

function start(request, action) {
    request.loading = true;
    request.error = null;
    request.requestId = action.meta.requestId;
}

function finish(request, action) {
    if (request.requestId !== action.meta.requestId) {
        return false;
    }

    request.loading = false;
    request.requestId = null;

    return true;
}

// Notification slice.

const notificationSlice = createSlice({
    name: "notifications",

    initialState: initialState(),

    reducers: {
        clearNotificationState: () => initialState(),

        refreshNotificationData: (state) => {
            state.list = {
                ...emptyRequest(),
                items: [],
                pagination: null,
                queryKey: null
            };

            state.count = {
                ...emptyRequest(),
                data: null
            };

            state.revision++;
        }
    },

    extraReducers: (builder) => {
        builder

            // ==================================
            // FETCH NOTIFICATIONS
            // ==================================

            .addCase(
                fetchNotifications.pending,
                (state, action) => {
                    state.list = {
                        ...emptyRequest(),
                        items: [],
                        pagination: null,
                        queryKey: JSON.stringify(
                            action.meta.arg || {}
                        )
                    };

                    start(state.list, action);
                }
            )

            .addCase(
                fetchNotifications.fulfilled,
                (state, action) => {
                    if (!finish(state.list, action)) return;

                    state.list.items =
                        action.payload.notifications;

                    state.list.pagination =
                        action.payload.pagination;
                }
            )

            .addCase(
                fetchNotifications.rejected,
                (state, action) => {
                    if (!finish(state.list, action)) return;

                    if (!action.meta.aborted) {
                        state.list.error =
                            action.payload ||
                            "Could not load notifications";
                    }
                }
            )

            // ==================================
            // FETCH UNREAD COUNT
            // ==================================

            .addCase(
                fetchNotificationUnreadCount.pending,
                (state, action) => {
                    start(state.count, action);
                }
            )

            .addCase(
                fetchNotificationUnreadCount.fulfilled,
                (state, action) => {
                    if (!finish(state.count, action)) return;

                    state.count.data =
                        action.payload.unreadCount;
                }
            )

            .addCase(
                fetchNotificationUnreadCount.rejected,
                (state, action) => {
                    if (!finish(state.count, action)) return;

                    if (!action.meta.aborted) {
                        state.count.error =
                            action.payload ||
                            "Unread count unavailable";
                    }
                }
            )

            // ==================================
            // MARK AS READ
            // ==================================

            .addCase(
                updateNotificationRead.pending,
                (state, action) => {
                    start(state.mutation, action);

                    state.mutation.target =
                        action.meta.arg.all
                            ? "all"
                            : action.meta.arg.id;
                }
            )

            .addCase(
                updateNotificationRead.fulfilled,
                (state, action) => {
                    if (!finish(state.mutation, action)) return;

                    state.mutation.target = null;

                    state.list = {
                        ...emptyRequest(),
                        items: [],
                        pagination: null,
                        queryKey: null
                    };

                    state.count = {
                        ...emptyRequest(),
                        data: null
                    };

                    state.revision++;
                }
            )

            .addCase(
                updateNotificationRead.rejected,
                (state, action) => {
                    if (!finish(state.mutation, action)) return;

                    state.mutation.target = null;

                    if (!action.meta.aborted) {
                        state.mutation.error =
                            action.payload ||
                            "Could not update notification";

                        state.revision++;
                    }
                }
            );
    }
});

export const {
    clearNotificationState,
    refreshNotificationData
} = notificationSlice.actions;

export default notificationSlice.reducer;