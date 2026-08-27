// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import DashboardLayout from "./components/DashboardLayout";
import AdminDashboard from "./pages/AdminDashboard";
import TechnicianDashboard from "./pages/TechnicianDashboard";
import CitizenDashboard from "./pages/CitizenDashboard";
import HomeDashboard from "./pages/HomeDashboard";
import Login from "./pages/LoginFixed";
import Register from "./pages/Register";
import ContactUs from "./pages/ContactUs";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";


function RequireRole({ allowedRoles, children }) {
  const token = localStorage.getItem("access_token");
  const role = (localStorage.getItem("user_role") || "").toLowerCase();
  const location = useLocation();

  if (!token || !role) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!allowedRoles.includes(role)) {
    return <Navigate to={`/${role}`} replace />;
  }

  return children;
}

export default function App() {
  return (
    <Router>
      <Routes>
        {/* Public welcome / auth pages use DashboardLayout (header shows only title) */}
        <Route
          path="/"
          element={
            <DashboardLayout title="Welcome">
              <HomeDashboard />
            </DashboardLayout>
          }
        />

        <Route
          path="/login"
          element={
            <DashboardLayout title="Login">
              <Login />
            </DashboardLayout>
          }
        />

        <Route
          path="/register"
          element={
            <DashboardLayout title="Create Account">
              <Register />
            </DashboardLayout>
          }
        />

        <Route
          path="/contact"
          element={
            <DashboardLayout title="Contact Us">
              <ContactUs />
            </DashboardLayout>
          }
        />

        <Route
          path="/forgot-password"
          element={
            <DashboardLayout title="Forgot Password">
              <ForgotPassword />
            </DashboardLayout>
          }
        />

        <Route
          path="/reset-password"
          element={
            <DashboardLayout title="Reset Password">
              <ResetPassword />
            </DashboardLayout>
          }
        />


        {/* Role dashboards: DashboardLayout provides header; each page renders its own inner sidebar */}
        <Route
          path="/citizen"
          element={
            <RequireRole allowedRoles={["citizen"]}>
              <DashboardLayout title="Citizen">
                <CitizenDashboard />
              </DashboardLayout>
            </RequireRole>
          }
        />

        <Route
          path="/technician"
          element={
            <RequireRole allowedRoles={["technician"]}>
              <DashboardLayout title="Technician">
                <TechnicianDashboard />
              </DashboardLayout>
            </RequireRole>
          }
        />

        <Route
          path="/admin"
          element={
            <RequireRole allowedRoles={["admin"]}>
              <DashboardLayout title="Admin">
                <AdminDashboard />
              </DashboardLayout>
            </RequireRole>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
