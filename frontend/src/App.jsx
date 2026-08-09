// src/App.jsx
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import DashboardLayout from "./components/DashboardLayout";
import AdminDashboard from "./pages/AdminDashboard";
import TechnicianDashboard from "./pages/TechnicianDashboard";
import CitizenDashboard from "./pages/CitizenDashboard";
import HomeDashboard from "./pages/HomeDashboard";
import Login from "./pages/LoginFixed";
import Register from "./pages/Register";
import ContactUs from "./pages/ContactUs";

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

        {/* Role dashboards: DashboardLayout provides header; each page renders its own inner sidebar */}
        <Route
          path="/citizen"
          element={
            <DashboardLayout title="Citizen">
              <CitizenDashboard />
            </DashboardLayout>
          }
        />

        <Route
          path="/technician"
          element={
            <DashboardLayout title="Technician">
              <TechnicianDashboard />
            </DashboardLayout>
          }
        />

        <Route
          path="/admin"
          element={
            <DashboardLayout title="Admin">
              <AdminDashboard />
            </DashboardLayout>
          }
        />
      </Routes>
    </Router>
  );
}
