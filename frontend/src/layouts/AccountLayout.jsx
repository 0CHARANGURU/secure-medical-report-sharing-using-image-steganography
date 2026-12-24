import { useSelector } from "react-redux";

import { Navigate } from "react-router-dom";

// Existing role-based layouts

import AdminLayout from "./AdminLayout.jsx";

import DoctorLayout from "./DoctorLayout.jsx";

import PatientLayout from "./PatientLayout.jsx";

// Existing logout hook

import usePortalLogout from "../hooks/usePortalLogout.js";

// Profile styles

import "../styles/profile.css";

function AccountLayout() {

    const user = useSelector(
        (state) => state.auth.user
    );

    const handleLogout = usePortalLogout();

    const role = user?.role?.toLowerCase();

    // =====================================
    // ADMIN ACCOUNT LAYOUT
    // =====================================

    if (role === "admin") {

        return <AdminLayout />;

    }

    // =====================================
    // DOCTOR ACCOUNT LAYOUT
    // =====================================

    if (role === "doctor") {

        return (
            <DoctorLayout
                onLogout={handleLogout}
            />
        );

    }

    // =====================================
    // PATIENT ACCOUNT LAYOUT
    // =====================================

    if (role === "patient") {

        return (
            <PatientLayout
                onLogout={handleLogout}
            />
        );

    }

    // Invalid or unavailable account

    return (
        <Navigate
            to="/login"
            replace
        />
    );

}

export default AccountLayout;