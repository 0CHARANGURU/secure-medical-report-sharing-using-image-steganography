import { useSelector } from "react-redux";

import {
    Navigate,
    Outlet
} from "react-router-dom";

import Loader from "../components/common/Loader.jsx";

import getDashboardRoute
    from "../utils/getDashboardRoute.js";

function PublicRoute() {

    const {
        user,
        isAuthenticated,
        initialized
    } = useSelector((state) => state.auth);

    if (!initialized) {
        return <Loader />;
    }

    if (isAuthenticated && user) {

        if (user.mustChangePassword) {

            return (
                <Navigate
                    to="/first-login"
                    replace
                />
            );

        }

        return (

            <Navigate

                to={getDashboardRoute(user.role)}

                replace

            />

        );

    }

    return <Outlet />;

}

export default PublicRoute;