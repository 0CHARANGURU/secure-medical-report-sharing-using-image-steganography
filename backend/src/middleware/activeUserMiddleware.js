import ApiError from "../utils/ApiError.js";

export const requireActiveUser = (req, res, next) => {

    if (!req.user?.isActive) {
        return next(
            new ApiError(403, "Account is deactivated")
        );
    }

    next();
};