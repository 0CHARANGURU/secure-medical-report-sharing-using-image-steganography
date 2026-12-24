import api from "./api.js";

import {
    ACTIVITY_ROLES
} from "../constants/activityConstants.js";

import {
    activityData,
    activityPage
} from "./notificationService.js";

export async function listAuditLogsAPI(
    role,
    params = {},
    signal
) {
    if (!ACTIVITY_ROLES.includes(role)) {
        throw new Error("Invalid audit scope");
    }

    const response = await api.get(
        "/audit/" + role,
        {
            params,
            signal
        }
    );

    return activityPage(
        activityData(response),
        "logs"
    );
}