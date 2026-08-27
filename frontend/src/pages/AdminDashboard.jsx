// src/pages/AdminDashboard.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Card from "../components/Card";
import Button from "../components/Button";
import Input from "../components/Input";
import StatCard from "../components/StatCard";

/* ---------- Toast Notification Component ---------- */
function Toasts({ toasts, removeToast }) {
  return (
    <div className="fixed right-4 top-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-2.5 rounded-lg shadow-lg text-white font-medium text-sm flex items-center justify-between gap-4 transition-all ${
            t.type === "error" ? "bg-red-600" : "bg-emerald-600"
          }`}
        >
          <span>{t.message}</span>
          <button onClick={() => removeToast(t.id)} className="opacity-80 hover:opacity-100 text-xs">
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

/* ---------- CSRF helper for Django ---------- */
function getCookie(name) {
  if (!document.cookie) return null;
  const cookies = document.cookie.split(";").map((c) => c.trim());
  for (const c of cookies) {
    if (c.startsWith(name + "=")) return decodeURIComponent(c.split("=")[1]);
  }
  return null;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("overview");
  const [loading, setLoading] = useState(true);

  // Backend state
  const [citizens, setCitizens] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [requests, setRequests] = useState([]);
  const [reports, setReports] = useState([]);
  const [links, setLinks] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [adminProfile, setAdminProfile] = useState(null);

  // Forms
  const [userForm, setUserForm] = useState({ username: "", email: "", phone: "", password: "" });
  const [adminProfileForm, setAdminProfileForm] = useState({ username: "", email: "", phone: "", password: "" });
  const [savingAdminProfile, setSavingAdminProfile] = useState(false);
  const [sensorForm, setSensorForm] = useState({ sensor_id: "", sensor_type: "Leakage", location: "", is_active: true });
  const [reportForm, setReportForm] = useState({ sensor_id: "", status: "Unverified" });
  const [linkForm, setLinkForm] = useState({ report: "", request: "" });
  const [assignForm, setAssignForm] = useState({ requestIds: [], status: "In Progress", message: "" });

  // Password recovery modal for Admin
  const [resetModal, setResetModal] = useState({ isOpen: false, user: null, newPassword: "", loading: false });

  // Filters & selections
  const [requestFilter, setRequestFilter] = useState("All");
  const [reportFilter, setReportFilter] = useState("All");
  const [selectedCitizenId, setSelectedCitizenId] = useState("");
  const [selectedTechnicianId, setSelectedTechnicianId] = useState("");
  const [selectedRequestId, setSelectedRequestId] = useState("");
  const [selectedNotificationId, setSelectedNotificationId] = useState("");

  // Toast state
  const [toasts, setToasts] = useState([]);

  // Axios API client
  const api = axios.create({
    baseURL: "/api",
    headers: { "Content-Type": "application/json" },
    withCredentials: true,
  });

  const _token = localStorage.getItem("access_token");
  if (_token) api.defaults.headers.common["Authorization"] = "Bearer " + _token;

  api.interceptors.request.use((config) => {
    const method = (config.method || "").toUpperCase();
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      const csrftoken = getCookie("csrftoken");
      if (csrftoken) config.headers["X-CSRFToken"] = csrftoken;
    }
    return config;
  });

  const getId = (obj) => obj?.id ?? obj?._id ?? obj?.sensor_id ?? "";

  const pushToast = (message, type = "success", timeout = 4000) => {
    const id = Date.now().toString();
    setToasts((t) => [...t, { id, message, type }]);
    if (timeout > 0) setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), timeout);
  };
  const removeToast = (id) => setToasts((t) => t.filter((x) => x.id !== id));

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_role");
    navigate("/login");
  };

  /* ---------- Fetch All Data ---------- */
  async function fetchAll() {
    setLoading(true);
    try {
      const [sRes, rRes, repRes, linkRes, notifRes, citizenRes, techRes, meRes] = await Promise.allSettled([
        api.get("/sensors/"),
        api.get("/requests/"),
        api.get("/reports/"),
        api.get("/links/"),
        api.get("/notifications/"),
        api.get("/users/?role=Citizen"),
        api.get("/users/?role=Technician"),
        api.get("/users/me/"),
      ]);

      if (sRes.status === "fulfilled") setSensors(Array.isArray(sRes.value.data) ? sRes.value.data : []);
      if (rRes.status === "fulfilled") setRequests(Array.isArray(rRes.value.data) ? rRes.value.data : []);
      if (repRes.status === "fulfilled") setReports(Array.isArray(repRes.value.data) ? repRes.value.data : []);
      if (linkRes.status === "fulfilled") setLinks(Array.isArray(linkRes.value.data) ? linkRes.value.data : []);
      if (notifRes.status === "fulfilled") setNotifications(Array.isArray(notifRes.value.data) ? notifRes.value.data : []);
      if (citizenRes.status === "fulfilled") setCitizens(Array.isArray(citizenRes.value.data) ? citizenRes.value.data : []);
      if (techRes.status === "fulfilled") setTechnicians(Array.isArray(techRes.value.data) ? techRes.value.data : []);
      if (meRes.status === "fulfilled") {
        setAdminProfile(meRes.value.data);
        setAdminProfileForm({
          username: meRes.value.data?.username || "",
          email: meRes.value.data?.email || "",
          phone: meRes.value.data?.phone || "",
          password: "",
        });
      }
    } catch (err) {
      console.error("fetchAll error", err);
      pushToast("Failed to load admin data. Check backend connection.", "error", 5000);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Validation Helpers ---------- */
  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }
  function passwordStrength(password) {
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    return score;
  }

  /* ---------- User CRUD Handlers ---------- */
  async function handleAddUser(e, role) {
    e.preventDefault();
    if (!userForm.username.trim()) return pushToast("Username required", "error");
    if (!validateEmail(userForm.email)) return pushToast("Valid email required", "error");
    if (userForm.password.length < 6) return pushToast("Password must be at least 6 characters", "error");

    try {
      const payload = {
        username: userForm.username.trim(),
        email: userForm.email.trim(),
        phone: userForm.phone.trim() || null,
        password: userForm.password,
        role: role,
      };
      const res = await api.post("/users/", payload);
      if (role === "Citizen") setCitizens((p) => [res.data, ...p]);
      else setTechnicians((p) => [res.data, ...p]);

      setUserForm({ username: "", email: "", phone: "", password: "" });
      pushToast(`${role} created successfully!`);
    } catch (err) {
      console.error("handleAddUser", err);
      pushToast(err?.response?.data?.detail || err?.response?.data?.username?.[0] || "Failed to create user", "error");
    }
  }

  async function handleDeleteCitizen() {
    if (!selectedCitizenId) return pushToast("Select a citizen to delete", "error");
    if (!window.confirm("Are you sure you want to delete this citizen?")) return;
    try {
      await api.delete(`/users/${selectedCitizenId}/`);
      setCitizens((p) => p.filter((c) => String(getId(c)) !== String(selectedCitizenId)));
      setSelectedCitizenId("");
      pushToast("Citizen account deleted");
    } catch (err) {
      console.error("handleDeleteCitizen", err);
      pushToast(err?.response?.data?.detail || "Failed to delete citizen", "error");
    }
  }

  async function handleDeleteTechnician() {
    if (!selectedTechnicianId) return pushToast("Select a technician to delete", "error");
    if (!window.confirm("Are you sure you want to delete this technician?")) return;
    try {
      await api.delete(`/users/${selectedTechnicianId}/`);
      setTechnicians((p) => p.filter((t) => String(getId(t)) !== String(selectedTechnicianId)));
      setSelectedTechnicianId("");
      pushToast("Technician account deleted");
    } catch (err) {
      console.error("handleDeleteTechnician", err);
      pushToast(err?.response?.data?.detail || "Failed to delete technician", "error");
    }
  }

  /* ---------- Admin Password Reset for Users ---------- */
  async function handleAdminRecoverPassword(e) {
    e.preventDefault();
    if (!resetModal.user || !resetModal.newPassword.trim()) {
      return pushToast("Please enter a new password", "error");
    }
    if (resetModal.newPassword.length < 6) {
      return pushToast("Password must be at least 6 characters", "error");
    }

    setResetModal((p) => ({ ...p, loading: true }));
    try {
      const uId = getId(resetModal.user);
      await api.patch(`/users/${uId}/`, { password: resetModal.newPassword.trim() });
      pushToast(`Password successfully reset for user "${resetModal.user.username}"!`);
      setResetModal({ isOpen: false, user: null, newPassword: "", loading: false });
    } catch (err) {
      console.error("handleAdminRecoverPassword error", err);
      pushToast(err?.response?.data?.detail || "Failed to reset password", "error");
      setResetModal((p) => ({ ...p, loading: false }));
    }
  }

  /* ---------- Admin Self-Profile Edit ---------- */
  async function handleUpdateAdminProfile(e) {
    e.preventDefault();
    setSavingAdminProfile(true);
    try {
      const payload = {
        username: adminProfileForm.username.trim(),
        email: adminProfileForm.email.trim(),
        phone: adminProfileForm.phone.trim() || null,
      };
      if (adminProfileForm.password.trim()) {
        payload.password = adminProfileForm.password.trim();
      }

      const res = await api.patch("/users/me/", payload);
      setAdminProfile(res.data);
      setAdminProfileForm((p) => ({ ...p, password: "" }));
      pushToast("Administrator profile updated successfully!");
    } catch (err) {
      console.error("handleUpdateAdminProfile error", err);
      pushToast(err?.response?.data?.detail || err?.response?.data?.username?.[0] || "Failed to update profile", "error");
    } finally {
      setSavingAdminProfile(false);
    }
  }

  /* ---------- Sensor Handlers ---------- */
  async function handleAddSensor(e) {
    e.preventDefault();
    if (!sensorForm.sensor_id.trim()) return pushToast("Sensor ID required", "error");
    if (!sensorForm.location.trim()) return pushToast("Location required", "error");

    try {
      const payload = {
        sensor_id: sensorForm.sensor_id.trim(),
        sensor_type: sensorForm.sensor_type,
        location: sensorForm.location.trim(),
        is_active: sensorForm.is_active,
      };
      const res = await api.post("/sensors/create/", payload);
      setSensors((p) => [res.data, ...p]);
      setSensorForm({ sensor_id: "", sensor_type: "Leakage", location: "", is_active: true });
      pushToast("Sensor registered successfully");
    } catch (err) {
      console.error("handleAddSensor", err);
      pushToast(err?.response?.data?.detail || err?.response?.data?.sensor_id?.[0] || "Failed to add sensor", "error");
    }
  }

  async function handleToggleSensor(sensor) {
    const sId = getId(sensor);
    if (!sId) return;
    try {
      const newStatus = !sensor.is_active;
      await api.patch(`/sensors/${sId}/`, { is_active: newStatus });
      setSensors((prev) => prev.map((s) => (getId(s) === sId ? { ...s, is_active: newStatus } : s)));
      pushToast(`Sensor ${sensor.sensor_id || sId} marked as ${newStatus ? "Active" : "Inactive"}`);
    } catch (err) {
      console.error("handleToggleSensor", err);
      pushToast(err?.response?.data?.detail || "Failed to update sensor status", "error");
    }
  }

  /* ---------- Reports Handlers ---------- */
  async function handleCreateReport(e) {
    e.preventDefault();
    if (!reportForm.sensor_id) return pushToast("Select a sensor", "error");
    try {
      const payload = {
        sensor_id: Number(reportForm.sensor_id),
        status: reportForm.status,
      };
      const res = await api.post("/reports/create/", payload);
      setReports((prev) => [res.data, ...prev]);
      setReportForm({ sensor_id: "", status: "Unverified" });
      pushToast("Leak report submitted successfully");
    } catch (err) {
      console.error("handleCreateReport", err);
      pushToast(err?.response?.data?.detail || "Failed to create report", "error");
    }
  }

  /* ---------- Links Handlers ---------- */
  async function handleCreateLink(e) {
    e.preventDefault();
    if (!linkForm.report) return pushToast("Select a leak report", "error");
    if (!linkForm.request) return pushToast("Select a citizen request", "error");
    try {
      const payload = {
        report: Number(linkForm.report),
        request: Number(linkForm.request),
      };
      const res = await api.post("/links/create/", payload);
      const linksRes = await api.get("/links/");
      setLinks(Array.isArray(linksRes.data) ? linksRes.data : [res.data, ...links]);
      setLinkForm({ report: "", request: "" });
      pushToast("Report linked to request successfully!");
    } catch (err) {
      console.error("handleCreateLink", err);
      pushToast(err?.response?.data?.detail || "Failed to link report to request", "error");
    }
  }

  /* ---------- Request Handlers ---------- */
  async function handleUpdateRequestStatus(newStatus) {
    if (!selectedRequestId) return pushToast("Select a request to update", "error");
    try {
      const payload = { status: newStatus };
      await api.patch(`/requests/${selectedRequestId}/update/`, payload);
      const r = await api.get("/requests/");
      setRequests(Array.isArray(r.data) ? r.data : []);
      setSelectedRequestId("");
      pushToast(`Request status updated to ${newStatus}`);
    } catch (err) {
      console.error("handleUpdateRequestStatus", err);
      pushToast(err?.response?.data?.detail || "Failed to update request", "error");
    }
  }

  async function handleAssignTask(e) {
    e.preventDefault();
    if (!assignForm.requestIds.length) return pushToast("Select at least one request", "error");
    try {
      await api.post("/notifications/create/", {
        request_ids: assignForm.requestIds.map((id) => Number(id)),
        status: assignForm.status,
        message: assignForm.message || null,
      });
      const [r, n] = await Promise.all([api.get("/requests/"), api.get("/notifications/")]);
      setRequests(Array.isArray(r.data) ? r.data : []);
      setNotifications(Array.isArray(n.data) ? n.data : []);
      setAssignForm({ requestIds: [], status: "In Progress", message: "" });
      pushToast("Request status updated & citizen notified.");
    } catch (err) {
      console.error("handleAssignTask", err);
      pushToast(err?.response?.data?.detail || "Failed to process requests", "error");
    }
  }

  /* ---------- Notification Handlers ---------- */
  async function markNotificationRead(notifId) {
    const idToMark = notifId || selectedNotificationId;
    if (!idToMark) return pushToast("Select a notification", "error");
    try {
      await api.patch(`/notifications/${idToMark}/update/`, { is_read: true });
      setNotifications((p) => p.map((n) => (String(getId(n)) === String(idToMark) ? { ...n, is_read: true } : n)));
      setSelectedNotificationId("");
      pushToast("Notification marked as read");
    } catch (err) {
      console.error("markNotificationRead", err);
      pushToast(err?.response?.data?.detail || "Failed to update notification", "error");
    }
  }

  /* ---------- Sub-Sections ---------- */

  // Overview Section
  const OverviewSection = () => (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          icon="📡"
          label="Active Sensors"
          value={sensors.filter((s) => s.is_active).length}
          change={`${sensors.length} total registered`}
          trend="neutral"
        />
        <StatCard
          icon="📝"
          label="Pending Requests"
          value={requests.filter((r) => r.status === "Pending").length}
          change={`${requests.length} total complaints`}
          trend={requests.filter((r) => r.status === "Pending").length > 0 ? "up" : "neutral"}
        />
        <StatCard
          icon="👥"
          label="Total Users"
          value={citizens.length + technicians.length}
          change={`${citizens.length} citizens, ${technicians.length} techs`}
          trend="neutral"
        />
      </div>

      <Card title="System Infrastructure Summary" subtitle="Live database counts across all system entities">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center p-5 bg-blue-50 rounded-xl border border-blue-100">
            <div className="text-3xl font-extrabold text-blue-700">{reports.length}</div>
            <p className="text-xs font-semibold text-blue-900 mt-1 uppercase tracking-wide">Leak Reports</p>
          </div>
          <div className="text-center p-5 bg-emerald-50 rounded-xl border border-emerald-100">
            <div className="text-3xl font-extrabold text-emerald-700">{links.length}</div>
            <p className="text-xs font-semibold text-emerald-900 mt-1 uppercase tracking-wide">Report Links</p>
          </div>
          <div className="text-center p-5 bg-purple-50 rounded-xl border border-purple-100">
            <div className="text-3xl font-extrabold text-purple-700">
              {notifications.filter((n) => !n.is_read).length}
            </div>
            <p className="text-xs font-semibold text-purple-900 mt-1 uppercase tracking-wide">Unread Alerts</p>
          </div>
          <div className="text-center p-5 bg-teal-50 rounded-xl border border-teal-100">
            <div className="text-3xl font-extrabold text-teal-700">
              {requests.filter((r) => r.status === "Resolved").length}
            </div>
            <p className="text-xs font-semibold text-teal-900 mt-1 uppercase tracking-wide">Resolved Leaks</p>
          </div>
        </div>
      </Card>

      <Card title="Quick Management Navigation" subtitle="Jump directly to system management modules">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Button onClick={() => setActiveSection("citizens")} variant="primary" fullWidth>
            Manage Citizens
          </Button>
          <Button onClick={() => setActiveSection("technicians")} variant="primary" fullWidth>
            Manage Technicians
          </Button>
          <Button onClick={() => setActiveSection("reports")} variant="secondary" fullWidth>
            Leak Reports
          </Button>
          <Button onClick={() => setActiveSection("profile")} variant="outline" fullWidth>
            My Admin Profile
          </Button>
        </div>
      </Card>
    </div>
  );

  // Citizens Section
  const CitizensSection = () => (
    <div className="space-y-6">
      <Card title="Register Citizen Account" subtitle="Create new community user credentials" icon="👤">
        <form onSubmit={(e) => handleAddUser(e, "Citizen")} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Input
              label="Username"
              value={userForm.username}
              onChange={(e) => setUserForm((p) => ({ ...p, username: e.target.value }))}
              placeholder="e.g. fatma_ali"
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={userForm.email}
              onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="citizen@example.com"
              required
            />
            <Input
              label="Phone Number (Optional)"
              type="tel"
              value={userForm.phone}
              onChange={(e) => setUserForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+255 77X XXX XXX"
            />
          </div>

          <div>
            <Input
              label="Account Password"
              type="password"
              required
              value={userForm.password}
              onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="Set user password"
            />
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth>
            Add Citizen User
          </Button>
        </form>
      </Card>

      <Card title="Existing Citizens" subtitle={`${citizens.length} registered citizens in database`} icon="👥">
        <div className="space-y-3">
          {citizens.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No citizens registered yet.</p>
          ) : (
            citizens.map((c) => (
              <div
                key={getId(c)}
                className="flex flex-col sm:flex-row sm:items-center justify-between border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-all gap-3 bg-white"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-gray-900">{c.username}</p>
                    <span className="text-xs px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-semibold">
                      Citizen #{getId(c)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">📧 {c.email || "No email"}</p>
                  <p className="text-sm text-gray-600">📞 {c.phone || "No phone number"}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setResetModal({ isOpen: true, user: c, newPassword: "", loading: false })}
                  >
                    🔑 Reset Password
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCitizenId(getId(c));
                      handleDeleteCitizen();
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );

  // Technicians Section
  const TechniciansSection = () => (
    <div className="space-y-6">
      <Card title="Register Field Technician" subtitle="Create credentials for field repair staff" icon="🛠️">
        <form onSubmit={(e) => handleAddUser(e, "Technician")} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Input
              label="Username"
              value={userForm.username}
              onChange={(e) => setUserForm((p) => ({ ...p, username: e.target.value }))}
              placeholder="e.g. tech_juma"
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={userForm.email}
              onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="tech@waterleak.local"
              required
            />
            <Input
              label="Phone Number"
              type="tel"
              value={userForm.phone}
              onChange={(e) => setUserForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+255 77X XXX XXX"
            />
          </div>

          <div>
            <Input
              label="Account Password"
              type="password"
              required
              value={userForm.password}
              onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="Set technician password"
            />
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth>
            Create Technician User
          </Button>
        </form>
      </Card>

      <Card title="Registered Technicians" subtitle={`${technicians.length} field engineers`} icon="👷">
        <div className="space-y-3">
          {technicians.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No technicians registered yet.</p>
          ) : (
            technicians.map((t) => (
              <div
                key={getId(t)}
                className="flex flex-col sm:flex-row sm:items-center justify-between border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-all gap-3 bg-white"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-gray-900">{t.username}</p>
                    <span className="text-xs px-2.5 py-0.5 bg-teal-100 text-teal-800 rounded-full font-semibold">
                      Technician #{getId(t)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">📧 {t.email || "No email"}</p>
                  <p className="text-sm text-gray-600">📞 {t.phone || "No phone number"}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setResetModal({ isOpen: true, user: t, newPassword: "", loading: false })}
                  >
                    🔑 Reset Password
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTechnicianId(getId(t));
                      handleDeleteTechnician();
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );

  // Sensors Section
  const SensorsSection = () => (
    <div className="space-y-6">
      <Card title="Register New Sensor" subtitle="Add IoT hardware sensor into municipal network" icon="📡">
        <form onSubmit={handleAddSensor} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Input
              label="Sensor Hardware ID"
              value={sensorForm.sensor_id}
              onChange={(e) => setSensorForm((p) => ({ ...p, sensor_id: e.target.value }))}
              placeholder="e.g. SENSOR-ZNZ-005"
              required
            />
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Sensor Type <span className="text-red-500">*</span>
              </label>
              <select
                value={sensorForm.sensor_type}
                onChange={(e) => setSensorForm((p) => ({ ...p, sensor_type: e.target.value }))}
                className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium"
              >
                <option value="Leakage">Leakage Sensor</option>
                <option value="Pressure">Pressure Sensor</option>
                <option value="Flow">Flow Sensor</option>
              </select>
            </div>
            <Input
              label="Location / Station"
              value={sensorForm.location}
              onChange={(e) => setSensorForm((p) => ({ ...p, location: e.target.value }))}
              placeholder="e.g. Stone Town - Pipeline #4"
              required
            />
          </div>

          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <input
              type="checkbox"
              id="admin-is-active"
              checked={sensorForm.is_active}
              onChange={(e) => setSensorForm((p) => ({ ...p, is_active: e.target.checked }))}
              className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
            />
            <label htmlFor="admin-is-active" className="text-sm font-semibold text-gray-700 cursor-pointer">
              Set sensor as Active immediately
            </label>
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth>
            Register Sensor
          </Button>
        </form>
      </Card>

      <Card
        title="IoT Sensor Hardware Network"
        subtitle={`${sensors.length} registered sensors (${sensors.filter((s) => s.is_active).length} online)`}
        icon="📡"
      >
        <div className="space-y-3">
          {sensors.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No sensors found in network.</p>
          ) : (
            sensors.map((s) => (
              <div
                key={getId(s)}
                className="flex flex-col sm:flex-row sm:items-center justify-between border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-all gap-4 bg-white"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-bold text-gray-900 text-base">{s.sensor_id}</span>
                    <span className="text-xs px-2.5 py-0.5 bg-blue-100 text-blue-800 rounded font-semibold">
                      {s.sensor_type}
                    </span>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                        s.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {s.is_active ? "Online / Active" : "Offline / Disabled"}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">📍 {s.location}</p>
                  {s.registered_at && (
                    <p className="text-xs text-gray-500 mt-1">
                      📅 Registered: {new Date(s.registered_at).toLocaleString()}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant={s.is_active ? "outline" : "primary"}
                    size="sm"
                    onClick={() => handleToggleSensor(s)}
                  >
                    {s.is_active ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );

  // Leak Reports Section
  const ReportsSection = () => {
    const filteredReports =
      reportFilter === "All" ? reports : reports.filter((r) => r.status === reportFilter);

    return (
      <div className="space-y-6">
        <Card title="Submit Field Leak Report" subtitle="Document anomaly detected by sensor or inspection" icon="⚠️">
          <form onSubmit={handleCreateReport} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Select Associated Sensor <span className="text-red-500">*</span>
                </label>
                <select
                  value={reportForm.sensor_id}
                  onChange={(e) => setReportForm((p) => ({ ...p, sensor_id: e.target.value }))}
                  className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium"
                  required
                >
                  <option value="">Select Sensor hardware...</option>
                  {sensors.map((s) => (
                    <option key={getId(s)} value={getId(s)}>
                      {s.sensor_id} ({s.sensor_type}) — {s.location}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Verification Status <span className="text-red-500">*</span>
                </label>
                <select
                  value={reportForm.status}
                  onChange={(e) => setReportForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium"
                >
                  <option value="Unverified">Unverified</option>
                  <option value="Verified">Verified</option>
                </select>
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" fullWidth>
              Submit Leak Report
            </Button>
          </form>
        </Card>

        <Card title="Recorded Leakage Reports" subtitle={`${reports.length} total logged events`} icon="📋">
          <div className="flex gap-2 mb-4">
            {["All", "Verified", "Unverified"].map((status) => (
              <button
                key={status}
                onClick={() => setReportFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  reportFilter === status
                    ? "bg-slate-900 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {status} ({status === "All" ? reports.length : reports.filter((r) => r.status === status).length})
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredReports.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No leakage reports match filter.</p>
            ) : (
              filteredReports.map((rep) => (
                <div
                  key={getId(rep)}
                  className="flex flex-col sm:flex-row sm:items-center justify-between border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-all gap-3 bg-white"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-gray-900">Report #{getId(rep)}</span>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                          rep.status === "Verified" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {rep.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700">
                      📡 Sensor: <span className="font-semibold">{rep.sensor?.sensor_id || rep.sensor_id || "Direct"}</span> (
                      {rep.sensor?.location || "Unknown location"})
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      🕐 Detected: {rep.detected_at ? new Date(rep.detected_at).toLocaleString() : "Recently"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setLinkForm((p) => ({ ...p, report: getId(rep) }));
                      setActiveSection("links");
                    }}
                  >
                    Link to Citizen Request →
                  </Button>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    );
  };

  // Report-Request Links Section
  const LinksSection = () => (
    <div className="space-y-6">
      <Card title="Correlate Sensor Alert with Citizen Complaint" subtitle="Create cross-system linkage" icon="🔗">
        <form onSubmit={handleCreateLink} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Select Sensor Leak Report <span className="text-red-500">*</span>
              </label>
              <select
                value={linkForm.report}
                onChange={(e) => setLinkForm((p) => ({ ...p, report: e.target.value }))}
                className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium text-sm"
                required
              >
                <option value="">Choose Report...</option>
                {reports.map((rep) => (
                  <option key={getId(rep)} value={getId(rep)}>
                    Report #{getId(rep)} — {rep.sensor?.sensor_id || "Sensor"} ({rep.sensor?.location || "Loc"}) [{rep.status}]
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Select Citizen Complaint Request <span className="text-red-500">*</span>
              </label>
              <select
                value={linkForm.request}
                onChange={(e) => setLinkForm((p) => ({ ...p, request: e.target.value }))}
                className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium text-sm"
                required
              >
                <option value="">Choose Citizen Request...</option>
                {requests.map((req) => (
                  <option key={getId(req)} value={getId(req)}>
                    Request #{getId(req)} — {req.location} ({req.citizen?.username || "Citizen"}) [{req.status}]
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth>
            Establish Linkage
          </Button>
        </form>
      </Card>

      <Card title="Active Incident Links" subtitle={`${links.length} correlated sensor/citizen events`} icon="🔗">
        <div className="space-y-3">
          {links.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No linkages recorded yet.</p>
          ) : (
            links.map((link) => {
              const rep = link.report_details || reports.find((r) => getId(r) === link.report);
              const req = link.request_details || requests.find((r) => getId(r) === link.request);

              return (
                <div key={getId(link)} className="border border-gray-200 rounded-xl p-5 bg-white shadow-sm space-y-3">
                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="text-sm font-bold text-gray-900">Link #{getId(link)}</span>
                    <span className="text-xs px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded font-semibold">
                      Connected
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-blue-50/60 p-3 rounded-lg border border-blue-100">
                      <p className="text-xs font-bold text-blue-900 uppercase">📡 Sensor Report #{link.report}</p>
                      <p className="text-sm text-gray-800 font-medium mt-1">
                        Sensor: {rep?.sensor?.sensor_id || rep?.sensor_id || "Hardware ID"}
                      </p>
                      <p className="text-xs text-gray-600">Location: {rep?.sensor?.location || "Area"}</p>
                      <p className="text-xs text-gray-500 mt-1">Status: {rep?.status || "Unverified"}</p>
                    </div>

                    <div className="bg-emerald-50/60 p-3 rounded-lg border border-emerald-100">
                      <p className="text-xs font-bold text-emerald-900 uppercase">📝 Citizen Request #{link.request}</p>
                      <p className="text-sm text-gray-800 font-medium mt-1">
                        Citizen: {req?.citizen?.username || "Resident"}
                      </p>
                      <p className="text-xs text-gray-600">Location: {req?.location || "Area"}</p>
                      <p className="text-xs text-gray-500 mt-1">Status: {req?.status || "Pending"}</p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>
    </div>
  );

  // Requests Section
  const RequestsSection = () => {
    const filteredRequests =
      requestFilter === "All" ? requests : requests.filter((r) => r.status === requestFilter);

    return (
      <div className="space-y-6">
        <Card title="Direct Status Modification" subtitle="Quick update for any complaint" icon="⚙️">
          <div className="space-y-4">
            <select
              value={selectedRequestId}
              onChange={(e) => setSelectedRequestId(e.target.value)}
              className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium"
            >
              <option value="">Select Request to modify...</option>
              {requests.map((r) => (
                <option key={getId(r)} value={getId(r)}>
                  #{getId(r)} — {r.description?.slice(0, 50)} ({r.location}) [{r.status}]
                </option>
              ))}
            </select>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Button type="button" onClick={() => handleUpdateRequestStatus("Pending")} variant="secondary" fullWidth>
                Mark Pending
              </Button>
              <Button type="button" onClick={() => handleUpdateRequestStatus("In Progress")} variant="primary" fullWidth>
                Mark In Progress
              </Button>
              <Button type="button" onClick={() => handleUpdateRequestStatus("Resolved")} variant="primary" fullWidth>
                Mark Resolved
              </Button>
            </div>
          </div>
        </Card>

        <Card title="Citizen Water Leak Requests" subtitle={`${requests.length} total logged complaints`} icon="📝">
          <div className="flex gap-2 mb-4 flex-wrap">
            {["All", "Pending", "In Progress", "Resolved"].map((status) => (
              <button
                key={status}
                onClick={() => setRequestFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  requestFilter === status
                    ? "bg-slate-900 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {status} ({status === "All" ? requests.length : requests.filter((r) => r.status === status).length})
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredRequests.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No requests found under filter.</p>
            ) : (
              filteredRequests.map((r) => (
                <div
                  key={getId(r)}
                  className="border border-gray-200 rounded-xl p-4 bg-white hover:shadow-sm transition-all"
                >
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded">
                          #{getId(r)}
                        </span>
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded ${
                            r.status === "Resolved"
                              ? "bg-green-100 text-green-800"
                              : r.status === "In Progress"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                      <p className="font-semibold text-gray-900 mt-1">{r.description}</p>
                      <p className="text-sm text-gray-600 mt-1">📍 {r.location}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        👤 Reported by: <span className="font-medium text-gray-700">{r.citizen?.username || "Citizen"}</span>
                        {r.citizen?.phone ? ` (📞 ${r.citizen.phone})` : ""}
                        {r.created_at ? ` • 📅 ${new Date(r.created_at).toLocaleString()}` : ""}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setLinkForm((p) => ({ ...p, request: getId(r) }));
                          setActiveSection("links");
                        }}
                      >
                        Link to Report
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    );
  };

  // Assign & Batch Notify Section
  const AssignSection = () => (
    <Card title="Batch Process Requests & Broadcast Notifications" subtitle="Dispatch assignments and notify citizens" icon="📢">
      <form onSubmit={handleAssignTask} className="space-y-5">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Select Request(s) to Update <span className="text-red-500">*</span>
          </label>
          <select
            multiple
            size={6}
            value={assignForm.requestIds}
            onChange={(e) => {
              const opts = Array.from(e.target.options);
              setAssignForm((p) => ({
                ...p,
                requestIds: opts.filter((o) => o.selected).map((o) => o.value),
              }));
            }}
            className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium text-sm"
          >
            {requests.map((r) => (
              <option key={getId(r)} value={getId(r)}>
                #{getId(r)} — {r.description?.slice(0, 60)} ({r.location}) [{r.status}]
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">Tip: Hold Ctrl (Windows) or Cmd (Mac) to select multiple requests.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              New Status <span className="text-red-500">*</span>
            </label>
            <select
              value={assignForm.status}
              onChange={(e) => setAssignForm((p) => ({ ...p, status: e.target.value }))}
              className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 font-medium"
            >
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress (Dispatched)</option>
              <option value="Resolved">Resolved (Completed)</option>
            </select>
          </div>
          <Input
            label="Custom Notification Message"
            value={assignForm.message}
            onChange={(e) => setAssignForm((p) => ({ ...p, message: e.target.value }))}
            placeholder="e.g. Technician team dispatched to location."
          />
        </div>

        <Button type="submit" variant="primary" size="lg" fullWidth>
          Update Status & Send Notifications
        </Button>
      </form>
    </Card>
  );

  // Notifications Section
  const NotificationsSection = () => (
    <Card title="System Notifications & Alerts" subtitle={`${notifications.length} alerts logged`} icon="🔔">
      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <select
            value={selectedNotificationId}
            onChange={(e) => setSelectedNotificationId(e.target.value)}
            className="px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 text-sm font-medium"
          >
            <option value="">Select notification to mark read...</option>
            {notifications
              .filter((n) => !n.is_read)
              .map((n) => (
                <option key={getId(n)} value={getId(n)}>
                  {n.message?.slice(0, 60)} — {new Date(n.created_at).toLocaleString()}
                </option>
              ))}
          </select>
          <Button type="button" onClick={() => markNotificationRead()} variant="primary" fullWidth>
            Mark Selected as Read
          </Button>
        </div>

        <div className="space-y-2">
          {notifications.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No notifications found.</p>
          ) : (
            notifications.map((n) => (
              <div
                key={getId(n)}
                className={`flex justify-between items-start border border-gray-200 rounded-lg p-4 transition-all ${
                  n.is_read ? "opacity-60 bg-gray-50" : "bg-blue-50/80 border-blue-200 shadow-sm"
                }`}
              >
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">{n.message}</p>
                  <p className="text-xs text-gray-600 mt-1">
                    📅 {n.created_at ? new Date(n.created_at).toLocaleString() : "Recent"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      n.is_read ? "bg-gray-200 text-gray-700" : "bg-blue-200 text-blue-800"
                    }`}
                  >
                    {n.is_read ? "Read" : "Unread"}
                  </span>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(getId(n))}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Card>
  );

  // Admin Profile View
  const AdminProfileView = () => (
    <div className="space-y-6">
      <Card title="Administrator Account Profile" subtitle="Your administrative credentials" icon="👤">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-xs font-bold text-gray-500 uppercase">Username</span>
              <p className="font-bold text-gray-900 text-lg mt-1">{adminProfile?.username || "—"}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-xs font-bold text-gray-500 uppercase">Email Address</span>
              <p className="font-bold text-gray-900 text-lg mt-1">{adminProfile?.email || "—"}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-xs font-bold text-gray-500 uppercase">Phone Number</span>
              <p className="font-bold text-gray-900 text-lg mt-1">{adminProfile?.phone || "Not registered"}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-xs font-bold text-gray-500 uppercase">Role</span>
              <p className="font-bold text-purple-700 text-lg mt-1">{adminProfile?.role || "Admin"}</p>
            </div>
          </div>
        </div>
      </Card>

      <Card title="Edit Details & Change Admin Password" subtitle="Update contact info or set a new password" icon="⚙️">
        <form onSubmit={handleUpdateAdminProfile} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Input
              label="Admin Username"
              value={adminProfileForm.username}
              onChange={(e) => setAdminProfileForm((p) => ({ ...p, username: e.target.value }))}
              placeholder="Admin username"
              required
            />
            <Input
              label="Admin Email"
              type="email"
              value={adminProfileForm.email}
              onChange={(e) => setAdminProfileForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="admin@waterleak.local"
              required
            />
            <Input
              label="Phone Number"
              type="tel"
              value={adminProfileForm.phone}
              onChange={(e) => setAdminProfileForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+255 77X XXX XXX"
            />
          </div>

          <div className="pt-2 border-t border-gray-100">
            <Input
              label="New Admin Password (Leave blank to keep current password)"
              type="password"
              value={adminProfileForm.password}
              onChange={(e) => setAdminProfileForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="Enter new admin password (optional)"
            />
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth disabled={savingAdminProfile}>
            {savingAdminProfile ? "Saving changes..." : "Save Admin Profile"}
          </Button>
        </form>
      </Card>
    </div>
  );

  /* ---------- Content Switcher ---------- */
  function renderContent() {
    switch (activeSection) {
      case "overview":
        return <OverviewSection />;
      case "citizens":
        return <CitizensSection />;
      case "technicians":
        return <TechniciansSection />;
      case "sensors":
        return <SensorsSection />;
      case "reports":
        return <ReportsSection />;
      case "links":
        return <LinksSection />;
      case "requests":
        return <RequestsSection />;
      case "assign":
        return <AssignSection />;
      case "notifications":
        return <NotificationsSection />;
      case "profile":
        return <AdminProfileView />;
      default:
        return <OverviewSection />;
    }
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-slate-100">
      <Toasts toasts={toasts} removeToast={removeToast} />

      {/* Admin Password Recovery Modal */}
      {resetModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <span>🔑</span> Reset User Password
              </h3>
              <button
                onClick={() => setResetModal({ isOpen: false, user: null, newPassword: "", loading: false })}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-sm text-gray-600">
              Assign a new password for user{" "}
              <span className="font-bold text-gray-900">{resetModal.user?.username}</span> ({resetModal.user?.role}).
            </p>

            <form onSubmit={handleAdminRecoverPassword} className="space-y-4">
              <Input
                label="New Password"
                type="password"
                value={resetModal.newPassword}
                onChange={(e) => setResetModal((p) => ({ ...p, newPassword: e.target.value }))}
                placeholder="Enter new password"
                required
              />

              <div className="flex gap-3 pt-2">
                <Button type="submit" variant="primary" fullWidth disabled={resetModal.loading}>
                  {resetModal.loading ? "Updating..." : "Save New Password"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  onClick={() => setResetModal({ isOpen: false, user: null, newPassword: "", loading: false })}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside className="w-full lg:w-72 bg-slate-900 text-white flex flex-col shadow-xl">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-2xl">💧</span>
            <div>
              <h1 className="text-xl font-bold tracking-tight">WaterLeak</h1>
              <p className="text-emerald-400 text-xs font-semibold uppercase tracking-wider">Admin Center</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {[
            { id: "overview", label: "Overview", icon: "📊" },
            { id: "citizens", label: "Citizens", icon: "👥" },
            { id: "technicians", label: "Technicians", icon: "🛠️" },
            { id: "sensors", label: "Sensors", icon: "📡" },
            { id: "reports", label: "Leak Reports", icon: "⚠️" },
            { id: "links", label: "Report Links", icon: "🔗" },
            { id: "requests", label: "Requests", icon: "📝" },
            { id: "assign", label: "Assign & Notify", icon: "📢" },
            { id: "notifications", label: "Notifications", icon: "🔔" },
            { id: "profile", label: "My Profile", icon: "👤" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all ${
                activeSection === item.id
                  ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/30"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}

          <hr className="border-slate-800 my-4" />
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-all"
          >
            <span>🚪</span>
            <span>Logout</span>
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        <header className="bg-white border-b border-gray-200 px-8 py-4 shadow-sm flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 capitalize">
              {activeSection.replace("_", " ")} Management
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">Control panel for water leakage monitoring infrastructure</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchAll} className="text-xs">
            ↻ Refresh Data
          </Button>
        </header>

        <div className="flex-1 p-8 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-96">
              <div className="text-center">
                <div className="animate-spin text-4xl mb-3">⏳</div>
                <p className="text-gray-600 font-medium text-sm">Syncing with database...</p>
              </div>
            </div>
          ) : (
            renderContent()
          )}
        </div>
      </main>
    </div>
  );
}
