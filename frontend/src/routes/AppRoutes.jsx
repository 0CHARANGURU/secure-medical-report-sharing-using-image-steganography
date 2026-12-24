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

// Phase 5 - Layouts
import DoctorLayout from "../layouts/DoctorLayout.jsx";
import PatientLayout from "../layouts/PatientLayout.jsx";

// Phase 5 - Doctor Pages
import SearchPatient from "../pages/doctor/SearchPatient.jsx";
import MyPatients from "../pages/doctor/MyPatients.jsx";
import SentRequests from "../pages/doctor/SentRequests.jsx";
import DoctorDirectory from "../pages/doctor/DoctorDirectory.jsx";

// Phase 5 - Patient Pages
import RelationshipRequests from "../pages/patient/RelationshipRequests.jsx";
import MyDoctors from "../pages/patient/MyDoctors.jsx";

// ==========================================
// PHASE 7 - DOCTOR MEDICAL REPORTS
// ==========================================

import UploadReport from "../pages/doctor/reports/UploadReport.jsx";

import MyReports from "../pages/doctor/reports/MyReports.jsx";

import ReceivedReports from "../pages/doctor/reports/ReceivedReports.jsx";

import ReportDetails from "../pages/doctor/reports/ReportDetails.jsx";

// ==========================================
// PHASE 7 - PATIENT MEDICAL REPORTS
// ==========================================

import PatientReports from "../pages/patient/reports/PatientReports.jsx";

import PatientReportDetails from "../pages/patient/reports/PatientReportDetails.jsx";

// Logout Hook
import usePortalLogout from "../hooks/usePortalLogout.js";

// ==========================
// ROUTE PROTECTION
// ==========================
import CreateReportRequest from "../pages/doctor/CreateReportRequest.jsx";

import SentReportRequests from "../pages/doctor/SentReportRequests.jsx";

import ReceivedReportRequests from "../pages/doctor/ReceivedReportRequests.jsx";

import ReportRequestDetails from "../pages/doctor/ReportRequestDetails.jsx";

// Phase 9 - Patient consent pages

import {
  ConsentRequests,
  ConsentHistory,
  ConsentDetails,
} from "../pages/patient/PatientConsentPages.jsx";

// Phase 9 - Doctor shared reports

import {
  SharedReports,
  SharedReportDetails,
} from "../pages/doctor/DoctorSharedReportPages.jsx";

import ProtectedRoute from "./ProtectedRoute.jsx";

import PublicRoute from "./PublicRoute.jsx";

import RoleRoute from "./RoleRoute.jsx";

import {
  EmergencyHistory,
  EmergencyNotifications,
  EmergencyDetails,
} from "../pages/patient/PatientEmergencyPages.jsx";

import PatientAccessManagement from "../pages/patient/PatientAccessManagement.jsx";

// Phase 12 - Notifications and Audit History

import NotificationCenter from "../pages/shared/NotificationCenter.jsx";

import AuditHistory from "../pages/shared/AuditHistory.jsx";

function AppRoutes() {
  const handleLogout = usePortalLogout();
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
            {/* Phase 12 - Admin Notifications */}

            <Route path="notifications" element={<NotificationCenter />} />

            {/* Phase 12 - Admin Audit Logs */}

            <Route path="audit-logs" element={<AuditHistory role="admin" />} />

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

        {/* ========================================
    DOCTOR ROUTES - PHASE 5
======================================== */}

        <Route element={<RoleRoute allowedRoles={["doctor"]} />}>
          <Route
            path="/doctor"
            element={<DoctorLayout onLogout={handleLogout} />}
          >
            {/* Default Doctor Route */}
            <Route index element={<Navigate to="dashboard" replace />} />

            {/* Doctor Dashboard */}
            <Route path="dashboard" element={<DoctorDashboard />} />
            {/* Phase 12 - Doctor Notifications */}

            <Route path="notifications" element={<NotificationCenter />} />

            {/* Phase 12 - Doctor Activity */}

            <Route path="activity" element={<AuditHistory role="doctor" />} />

            {/* Search Patient */}
            <Route path="search-patient" element={<SearchPatient />} />

            {/* My Patients */}
            <Route path="my-patients" element={<MyPatients />} />

            {/* Sent Requests */}
            <Route path="sent-requests" element={<SentRequests />} />

            {/* Doctor Directory */}
            <Route path="directory" element={<DoctorDirectory />} />
            <Route path="reports" element={<MyReports />} />

            <Route path="reports/upload" element={<UploadReport />} />

            <Route path="reports/received" element={<ReceivedReports />} />

            <Route path="reports/:id" element={<ReportDetails />} />
            {/* Phase 8 - Medical Report Requests */}

            <Route
              path="report-requests/create"
              element={<CreateReportRequest />}
            />

            <Route
              path="report-requests/sent"
              element={<SentReportRequests />}
            />

            <Route
              path="report-requests/received"
              element={<ReceivedReportRequests />}
            />

            <Route
              path="report-requests/:requestId"
              element={<ReportRequestDetails />}
            />
            {/* Phase 9 - Shared Medical Reports */}

            <Route path="shared-reports" element={<SharedReports />} />

            <Route
              path="shared-reports/:requestId"
              element={<SharedReportDetails />}
            />
          </Route>
        </Route>

        {/* ========================== */}
        {/* PATIENT MODULE */}
        {/* ========================== */}

        {/* ========================================
    PATIENT ROUTES - PHASE 5
======================================== */}

        <Route element={<RoleRoute allowedRoles={["patient"]} />}>
          <Route
            path="/patient"
            element={<PatientLayout onLogout={handleLogout} />}
          >
            {/* Default Patient Route */}
            <Route index element={<Navigate to="dashboard" replace />} />

            {/* Patient Dashboard */}
            <Route path="dashboard" element={<PatientDashboard />} />
            {/* Phase 12 - Patient Notifications */}

            <Route path="notifications" element={<NotificationCenter />} />

            {/* Phase 12 - Patient Medical Report Activity */}

            <Route path="activity" element={<AuditHistory role="patient" />} />

            {/* Relationship Requests */}
            <Route
              path="relationship-requests"
              element={<RelationshipRequests />}
            />

            {/* My Doctors */}
            <Route path="my-doctors" element={<MyDoctors />} />
            <Route path="reports" element={<PatientReports />} />

            <Route path="reports/:id" element={<PatientReportDetails />} />
            {/* Phase 9 - Patient Consent Management */}

            <Route path="consents" element={<ConsentRequests />} />

            <Route path="consents/history" element={<ConsentHistory />} />

            <Route path="consents/:requestId" element={<ConsentDetails />} />
            {/* Phase 10 - Emergency access */}

            <Route path="emergencies" element={<EmergencyHistory />} />

            <Route
              path="emergencies/notifications"
              element={<EmergencyNotifications />}
            />

            <Route
              path="emergencies/:requestId"
              element={<EmergencyDetails />}
            />
            <Route path="access-grants" element={<PatientAccessManagement />} />
          </Route>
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
