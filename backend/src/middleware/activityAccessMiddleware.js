import ApiError from "../utils/ApiError.js";
import { ROLES } from "../constants/roles.js";

// authenticate already loads the current database user and checks tokenVersion.
// The existing active-user and first-login middleware run before this guard.
export function requireActivityActor(req, res, next) {
  const user = req.user;
  if (!user?._id || !Object.values(ROLES).includes(user.role)) {
    return next(new ApiError(403, "Access forbidden"));
  }
  req.activityActor = { _id: user._id, role: user.role };
  res.set("Cache-Control", "private, no-store");
  next();
}
