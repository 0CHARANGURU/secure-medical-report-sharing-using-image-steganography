import { Routes, Route, Navigate } from "react-router-dom";

// ==========================
// AUTHENTICATION PAGES
// ==========================

import Login from "../pages/auth/Login.jsx";

import FirstLogin from "../pages/auth/FirstLogin.jsx";

import ForgotPassword from "../pages/auth/ForgotPassword.jsx";

import ResetPassword from "../pages/auth/ResetPassword.jsx";

// ==========================
// LAYOUTS
// ==========================

import AdminLayout from "../layouts/AdminLayout.jsx";

import AccountLayout from "../layouts/AccountLayout.jsx";

// ==========================
// ADMIN PAGES
// ==========================

import AdminDashboard from "../pages/admin/AdminDashboard.jsx";

import CreateDoctor from "../pages/admin/CreateDoctor.jsx";

import CreatePatient from "../pages/admin/CreatePatient.jsx";

import ManageDoctors from "../pages/admin/ManageDoctors.jsx";

import ManagePatients from "../pages/admin/ManagePatients.jsx";

import DoctorDetails from "../pages/admin/DoctorDetails.jsx";

import PatientDetails from "../pages/admin/PatientDetails.jsx";

// ==========================
// DOCTOR AND PATIENT PAGES
// ==========================

import DoctorDashboard from "../pages/doctor/DoctorDashboard.jsx";

import PatientDashboard from "../pages/patient/PatientDashboard.jsx";

// ==========================
// SHARED PROFILE PAGES
// ==========================

import Profile from "../pages/shared/Profile.jsx";

import EditProfile from "../pages/shared/EditProfile.jsx";

import ChangePassword from "../pages/shared/ChangePassword.jsx";

import ChangeEmail from "../pages/shared/ChangeEmail.jsx";

import VerifyEmail from "../pages/shared/VerifyEmail.jsx";

// ==========================
// ERROR PAGES
// ==========================

import Unauthorized from "../pages/errors/Unauthorized.jsx";

import NotFound from "../pages/errors/NotFound.jsx";

// ==========================
// ROUTE PROTECTION
// ==========================

import ProtectedRoute from "./ProtectedRoute.jsx";

import PublicRoute from "./PublicRoute.jsx";

import RoleRoute from "./RoleRoute.jsx";

function AppRoutes() {
  return (
    <Routes>
      {/* Default Route */}

      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* ========================== */}
      {/* ACCOUNT RECOVERY ROUTES */}
      {/* ========================== */}

      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route path="/reset-password" element={<ResetPassword />} />

      <Route path="/verify-email" element={<VerifyEmail />} />

      {/* ========================== */}
      {/* PUBLIC ROUTES */}
      {/* ========================== */}

      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
      </Route>

      {/* ========================== */}
      {/* PROTECTED ROUTES */}
      {/* ========================== */}

      <Route element={<ProtectedRoute />}>
        {/* Mandatory first login */}

        <Route path="/first-login" element={<FirstLogin />} />

        {/* ========================== */}
        {/* SHARED PROFILE MODULE */}
        {/* ========================== */}

        <Route
          element={<RoleRoute allowedRoles={["admin", "doctor", "patient"]} />}
        >
          <Route element={<AccountLayout />}>
            <Route path="/profile" element={<Profile />} />

            <Route path="/profile/edit" element={<EditProfile />} />

            <Route
              path="/profile/change-password"
              element={<ChangePassword />}
            />

            <Route path="/profile/change-email" element={<ChangeEmail />} />
          </Route>
        </Route>

        {/* ========================== */}
        {/* ADMIN MODULE */}
        {/* ========================== */}

        <Route element={<RoleRoute allowedRoles={["admin"]} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />

            <Route path="dashboard" element={<AdminDashboard />} />

            {/* Doctor Management */}

            <Route path="doctors" element={<ManageDoctors />} />

            <Route path="doctors/create" element={<CreateDoctor />} />

            <Route path="doctors/:id" element={<DoctorDetails />} />

            {/* Patient Management */}

            <Route path="patients" element={<ManagePatients />} />

            <Route path="patients/create" element={<CreatePatient />} />

            <Route path="patients/:id" element={<PatientDetails />} />
          </Route>
        </Route>

        {/* ========================== */}
        {/* DOCTOR MODULE */}
        {/* ========================== */}

        <Route element={<RoleRoute allowedRoles={["doctor"]} />}>
          <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
        </Route>

        {/* ========================== */}
        {/* PATIENT MODULE */}
        {/* ========================== */}

        <Route element={<RoleRoute allowedRoles={["patient"]} />}>
          <Route path="/patient/dashboard" element={<PatientDashboard />} />
        </Route>
      </Route>

      {/* ========================== */}
      {/* ERROR ROUTES */}
      {/* ========================== */}

      <Route path="/unauthorized" element={<Unauthorized />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default AppRoutes;
