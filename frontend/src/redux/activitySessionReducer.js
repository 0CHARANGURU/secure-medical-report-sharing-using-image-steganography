import {
    activityIdentity
} from "../constants/activityConstants.js";

export function createActivitySessionReducer(
    combinedReducer,
    notificationReducer,
    auditReducer
) {
    return (state, action) => {
        const previousIdentity =
            activityIdentity(state?.auth);

        const next = combinedReducer(state, action);

        const nextIdentity =
            activityIdentity(next.auth);

        if (previousIdentity !== nextIdentity) {
            return {
                ...next,

                notifications: notificationReducer(
                    undefined,
                    {
                        type: "activity/sessionReset"
                    }
                ),

                audit: auditReducer(
                    undefined,
                    {
                        type: "activity/sessionReset"
                    }
                )
            };
        }

        return next;
    };
}