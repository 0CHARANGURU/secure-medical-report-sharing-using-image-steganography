import api from "./api.js";

// Validate the common API response.

export function activityData(response) {
    const data = response?.data?.data;

    if (
        response?.data?.success !== true ||
        !data ||
        typeof data !== "object"
    ) {
        throw new Error("Unexpected activity API response");
    }

    return data;
}

// Validate paginated responses.

export function activityPage(data, collection) {
    const p = data.pagination;

    if (
        !Array.isArray(data[collection]) ||
        !p ||
        ![
            p.page,
            p.limit,
            p.total,
            p.totalPages
        ].every(Number.isSafeInteger)
    ) {
        throw new Error("Invalid activity pagination response");
    }

    return data;
}

// Get notifications.

export async function listNotificationsAPI(
    params = {},
    signal
) {
    const response = await api.get("/notifications", {
        params,
        signal
    });

    return activityPage(
        activityData(response),
        "notifications"
    );
}

// Get unread notification count.

export async function getNotificationUnreadCountAPI(signal) {
    const response = await api.get(
        "/notifications/unread-count",
        { signal }
    );

    const data = activityData(response);

    if (
        !Number.isSafeInteger(data.unreadCount) ||
        data.unreadCount < 0
    ) {
        throw new Error("Invalid notification count");
    }

    return data;
}

// Mark individual notification as read.

export async function markNotificationReadAPI(id, signal) {
    const response = await api.patch(
        "/notifications/" + encodeURIComponent(id) + "/read",
        {},
        { signal }
    );

    return activityData(response);
}

// Mark all notifications as read.

export async function markAllNotificationsReadAPI(signal) {
    const response = await api.patch(
        "/notifications/read-all",
        {},
        { signal }
    );

    return activityData(response);
}