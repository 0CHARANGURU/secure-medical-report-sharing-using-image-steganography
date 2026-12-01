import { useSelector } from "react-redux";

import {
    Navigate,
    Outlet
} from "react-router-dom";

function RoleRoute({ allowedRoles }) {

    const { user } = useSelector(
        (state) => state.auth
    );

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (user.mustChangePassword) {

        return (
            <Navigate
                to="/first-login"
                replace
            />
        );

    }

    if (!allowedRoles.includes(user.role)) {

        return (
            <Navigate
                to="/unauthorized"
                replace
            />
        );

    }

    return <Outlet />;

}

export default RoleRoute;