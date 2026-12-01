import ApiError from "../utils/ApiError.js";

export const requirePasswordChanged = (
    req,
    res,
    next
) => {
    if (req.user?.mustChangePassword) {
        return next(
            new ApiError(
                403,
                "You must change your temporary password"
            )
        );
    }

    next();
};