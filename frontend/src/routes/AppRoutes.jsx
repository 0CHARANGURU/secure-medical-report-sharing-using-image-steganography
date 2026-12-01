// import { Routes, Route, Navigate } from "react-router-dom";

// // Authentication pages
// import Login from "../pages/auth/Login.jsx";
// import FirstLogin from "../pages/auth/FirstLogin.jsx";

// // Dashboards
// import AdminDashboard from "../pages/admin/AdminDashboard.jsx";

// import DoctorDashboard from "../pages/doctor/DoctorDashboard.jsx";
// import PatientDashboard from "../pages/patient/PatientDashboard.jsx";

// // Error pages
// import Unauthorized from "../pages/errors/Unauthorized.jsx";

// import NotFound from "../pages/errors/NotFound.jsx";

// // Route protection
// import ProtectedRoute from "./ProtectedRoute.jsx";
// import PublicRoute from "./PublicRoute.jsx";
// import RoleRoute from "./RoleRoute.jsx";

// function AppRoutes() {
//   return (
//     <Routes>
//       {/* Default route */}

//       <Route path="/" element={<Navigate to="/login" replace />} />

//       {/* Public routes */}

//       <Route element={<PublicRoute />}>
//         <Route path="/login" element={<Login />} />
//       </Route>

//       {/* Protected routes */}

//       <Route element={<ProtectedRoute />}>
//         {/* Mandatory password change */}

//         <Route path="/first-login" element={<FirstLogin />} />

//         {/* Admin routes */}

//         <Route element={<RoleRoute allowedRoles={["admin"]} />}>
//           <Route path="/admin/dashboard" element={<AdminDashboard />} />
//         </Route>

//         {/* Doctor routes */}

//         <Route element={<RoleRoute allowedRoles={["doctor"]} />}>
//           <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
//         </Route>

//         {/* Patient routes */}

//         <Route element={<RoleRoute allowedRoles={["patient"]} />}>
//           <Route path="/patient/dashboard" element={<PatientDashboard />} />
//         </Route>
//       </Route>

//       {/* Error routes */}

//       <Route path="/unauthorized" element={<Unauthorized />} />

//       <Route path="*" element={<NotFound />} />
//     </Routes>
//   );
// }

// export default AppRoutes;

import { Routes, Route, Navigate } from "react-router-dom";

// Authentication pages

import Login from "../pages/auth/Login.jsx";
import FirstLogin from "../pages/auth/FirstLogin.jsx";

// Admin layout

import AdminLayout from "../layouts/AdminLayout.jsx";

// Admin pages

import AdminDashboard from "../pages/admin/AdminDashboard.jsx";

import CreateDoctor from "../pages/admin/CreateDoctor.jsx";

import CreatePatient from "../pages/admin/CreatePatient.jsx";

import ManageDoctors from "../pages/admin/ManageDoctors.jsx";

import ManagePatients from "../pages/admin/ManagePatients.jsx";

import DoctorDetails from "../pages/admin/DoctorDetails.jsx";

import PatientDetails from "../pages/admin/PatientDetails.jsx";

// Doctor and Patient dashboards

import DoctorDashboard from "../pages/doctor/DoctorDashboard.jsx";

import PatientDashboard from "../pages/patient/PatientDashboard.jsx";

// Error pages

import Unauthorized from "../pages/errors/Unauthorized.jsx";

import NotFound from "../pages/errors/NotFound.jsx";

// Route protection

import ProtectedRoute from "./ProtectedRoute.jsx";
import PublicRoute from "./PublicRoute.jsx";
import RoleRoute from "./RoleRoute.jsx";

function AppRoutes() {
  return (
    <Routes>
      {/* Default Route */}

      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Public Routes */}

      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
      </Route>

      {/* Protected Routes */}

      <Route element={<ProtectedRoute />}>
        {/* First Login */}

        <Route path="/first-login" element={<FirstLogin />} />

        {/* ADMIN MODULE */}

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

        {/* DOCTOR MODULE */}

        <Route element={<RoleRoute allowedRoles={["doctor"]} />}>
          <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
        </Route>

        {/* PATIENT MODULE */}

        <Route element={<RoleRoute allowedRoles={["patient"]} />}>
          <Route path="/patient/dashboard" element={<PatientDashboard />} />
        </Route>
      </Route>

      {/* Error Routes */}

      <Route path="/unauthorized" element={<Unauthorized />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default AppRoutes;
