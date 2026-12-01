import { useSelector } from "react-redux";

import {
    Navigate,
    Outlet
} from "react-router-dom";

import Loader from "../components/common/Loader.jsx";

function ProtectedRoute() {

    const {
        isAuthenticated,
        initialized
    } = useSelector((state) => state.auth);

    if (!initialized) {
        return <Loader />;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;

}

export default ProtectedRoute;