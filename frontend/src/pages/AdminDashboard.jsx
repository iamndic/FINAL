// src/pages/AdminDashboard.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Card from "../components/Card";
import Button from "../components/Button";
import Input from "../components/Input";
import StatCard from "../components/StatCard";

/* ---------- Small Toast component ---------- */
function Toasts({ toasts, removeToast }) {
  return (
    <div className="fixed right-4 top-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className={`px-4 py-2 rounded-lg shadow-lg text-white ${t.type === "error" ? "bg-red-500" : "bg-green-500"}`}>
          <div className="flex items-center justify-between gap-4">
            <div className="text-sm font-medium">{t.message}</div>
            <button onClick={() => removeToast(t.id)} className="text-xs opacity-80 hover:opacity-100">×</button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- CSRF helper for Django ---------- */
function getCookie(name) {
  if (!document.cookie) return null;
  const cookies = document.cookie.split(";").map(c => c.trim());
  for (const c of cookies) {
    if (c.startsWith(name + "=")) return decodeURIComponent(c.split("=")[1]);
  }
  return null;
}

/* ---------- AdminDashboard component ---------- */
export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("overview");

  // backend lists
  const [citizens, setCitizens] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [requests, setRequests] = useState([]);
  const [reports, setReports] = useState([]);
  const [links, setLinks] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // forms
  const [userForm, setUserForm] = useState({ username: "", email: "", status: "active", password: "" });
  const [sensorForm, setSensorForm] = useState({ sensor_id: "", sensor_type: "Leakage", location: "", is_active: true });
  const [requestForm, setRequestForm] = useState({ description: "", location: "" });
  const [assignForm, setAssignForm] = useState({ requestId: "", technicianId: "" });

  // selections for delete/update
  const [selectedCitizenId, setSelectedCitizenId] = useState("");
  const [selectedTechnicianId, setSelectedTechnicianId] = useState("");
  const [selectedSensorId, setSelectedSensorId] = useState("");
  const [selectedRequestId, setSelectedRequestId] = useState("");
  const [selectedNotificationId, setSelectedNotificationId] = useState("");

  // toasts
  const [toasts, setToasts] = useState([]);

    /* ---------- Axios instance configured for Django / JWT ---------- */
  const api = axios.create({
    baseURL: "/api",
    headers: { "Content-Type": "application/json" },
    withCredentials: true,
  });

  // Attach JWT token from localStorage if present
  const _token = localStorage.getItem("access_token");
  if (_token) api.defaults.headers.common["Authorization"] = "Bearer " + _token;

  function setJwtToken(token) {
    if (token) api.defaults.headers.common["Authorization"] = "Bearer " + token;
    else delete api.defaults.headers.common["Authorization"];
  }

  // Attach CSRF token for unsafe methods (Django expects X-CSRFToken). Backend uses JWT; CSRF header is harmless.
  api.interceptors.request.use((config) => {
    const method = (config.method || "").toUpperCase();
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      const csrftoken = getCookie("csrftoken");
      if (csrftoken) config.headers["X-CSRFToken"] = csrftoken;
    }
    return config;
  });

  // tolerant id getter (prefers id)
  const getId = (obj) => obj?.id ?? obj?._id ?? obj?.sensor_id ?? "";

  // toast helpers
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

  /* ---------- Fetch initial data ---------- */
  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchAll() {
    try {
      const [
        sRes,
        rRes,
        repRes,
        linkRes,
        notifRes,
        citizenRes,
        techRes
      ] = await Promise.all([
        api.get("/sensors/"),
        api.get("/requests/?status=Pending"),
        api.get("/reports/"),
        api.get("/links/"),
        api.get("/notifications/"),
        api.get("/users/?role=Citizen"),
        api.get("/users/?role=Technician")
      ]);

      setCitizens(Array.isArray(citizenRes.data) ? citizenRes.data : []);
      setTechnicians(Array.isArray(techRes.data) ? techRes.data : []);
      setSensors(Array.isArray(sRes.data) ? sRes.data : []);
      setRequests(Array.isArray(rRes.data) ? rRes.data : []);
      setReports(Array.isArray(repRes.data) ? repRes.data : []);
      setLinks(Array.isArray(linkRes.data) ? linkRes.data : []);
      setNotifications(Array.isArray(notifRes.data) ? notifRes.data : []);
    } catch (err) {
      console.error("fetchAll error", err);
      pushToast("Failed to load admin data. Check console.", "error", 6000);
    }
  }

  /* ---------- Validation helpers ---------- */
  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }
  function passwordStrength(password) {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  }

  /* ---------- User management (handled by Django admin) ---------- */
  // User management: use backend /api/users/ endpoints (Admin-only)
  async function handleAddUser(e, role) {
    e.preventDefault();
    if (!userForm.username.trim()) return pushToast("Username required", "error");
    if (!validateEmail(userForm.email)) return pushToast("Valid email required", "error");
    if (passwordStrength(userForm.password) < 2) return pushToast("Choose a stronger password", "error");

    try {
      const payload = {
        username: userForm.username.trim(),
        email: userForm.email.trim(),
        password: userForm.password,
        role: role
      };
      const res = await api.post("/users/", payload);
      if (role === "Citizen") setCitizens((p) => [res.data, ...p]);
      else setTechnicians((p) => [res.data, ...p]);

      setUserForm({ username: "", email: "", status: "active", password: "" });
      pushToast("User created");
    } catch (err) {
      console.error("handleAddUser", err);
      pushToast(err?.response?.data?.detail || "Failed to create user", "error");
    }
  }

  async function handleDeleteCitizen() {
    if (!selectedCitizenId) return pushToast("Select a citizen to delete", "error");
    if (!window.confirm("Delete selected citizen?")) return;
    try {
      await api.delete(`/users/${selectedCitizenId}/`);
      setCitizens((p) => p.filter((c) => getId(c) !== selectedCitizenId));
      setSelectedCitizenId("");
      pushToast("Citizen deleted");
    } catch (err) {
      console.error("handleDeleteCitizen", err);
      pushToast(err?.response?.data?.detail || "Failed to delete citizen", "error");
    }
  }

  async function handleDeleteTechnician() {
    if (!selectedTechnicianId) return pushToast("Select a technician to delete", "error");
    if (!window.confirm("Delete selected technician?")) return;
    try {
      await api.delete(`/users/${selectedTechnicianId}/`);
      setTechnicians((p) => p.filter((t) => getId(t) !== selectedTechnicianId));
      setSelectedTechnicianId("");
      pushToast("Technician deleted");
    } catch (err) {
      console.error("handleDeleteTechnician", err);
      pushToast(err?.response?.data?.detail || "Failed to delete technician", "error");
    }
  }

  /* ---------- Request management (uses your endpoints) ---------- */
  async function handleCreateRequest(e) {
    e.preventDefault();
    if (!requestForm.description.trim()) return pushToast("Description required", "error");
    if (!requestForm.location.trim()) return pushToast("Location required", "error");

    try {
      const payload = { description: requestForm.description.trim(), location: requestForm.location.trim() };
      const res = await api.post("/requests/create/", payload);
      setRequests((p) => [res.data, ...p]);
      setRequestForm({ description: "", location: "" });
      pushToast("Request created");
    } catch (err) {
      console.error("handleCreateRequest", err);
      pushToast(err?.response?.data?.detail || "Failed to create request", "error");
    }
  }

  async function handleUpdateRequestStatus(newStatus) {
    if (!selectedRequestId) return pushToast("Select a request to update", "error");
    try {
      const payload = { status: newStatus };
      await api.patch(`/requests/${selectedRequestId}/update/`, payload);
      // refresh pending requests
      const r = await api.get("/requests/?status=Pending");
      setRequests(Array.isArray(r.data) ? r.data : []);
      setSelectedRequestId("");
      pushToast("Request updated");
    } catch (err) {
      console.error("handleUpdateRequestStatus", err);
      pushToast(err?.response?.data?.detail || "Failed to update request", "error");
    }
  }

  /* ---------- Sensor management (uses your endpoints) ---------- */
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
      pushToast("Sensor added");
    } catch (err) {
      console.error("handleAddSensor", err);
      pushToast(err?.response?.data?.detail || "Failed to add sensor", "error");
    }
  }

  async function handleDeleteSensor() {
    if (!selectedSensorId) return pushToast("Select a sensor to delete", "error");
    if (!window.confirm("Delete selected sensor?")) return;
    try {
      await api.delete(`/sensors/${selectedSensorId}/`);
      setSensors((p) => p.filter((s) => getId(s) !== selectedSensorId));
      setSelectedSensorId("");
      pushToast("Sensor deleted");
    } catch (err) {
      console.error("handleDeleteSensor", err);
      pushToast(err?.response?.data?.detail || "Failed to delete sensor", "error");
    }
  }

  /* ---------- Reports & Links ---------- */
  async function handleCreateReport(payload) {
    try {
      const res = await api.post("/reports/create/", payload);
      setReports((p) => [res.data, ...p]);
      pushToast("Report created");
    } catch (err) {
      console.error("handleCreateReport", err);
      pushToast(err?.response?.data?.detail || "Failed to create report", "error");
    }
  }

  async function handleCreateLink(payload) {
    try {
      const res = await api.post("/links/create/", payload);
      setLinks((p) => [res.data, ...p]);
      pushToast("Link created");
    } catch (err) {
      console.error("handleCreateLink", err);
      pushToast(err?.response?.data?.detail || "Failed to create link", "error");
    }
  }

  /* ---------- Notifications ---------- */
  async function markNotificationRead() {
    if (!selectedNotificationId) return pushToast("Select a notification", "error");
    try {
      await api.patch(`/notifications/${selectedNotificationId}/update/`, { is_read: true });
      setNotifications((p) => p.map(n => (getId(n) === selectedNotificationId ? { ...n, is_read: true } : n)));
      setSelectedNotificationId("");
      pushToast("Notification marked read");
    } catch (err) {
      console.error("markNotificationRead", err);
      pushToast(err?.response?.data?.detail || "Failed to update notification", "error");
    }
  }

  /* ---------- Assign Task UI (frontend-only behavior) ---------- */
  async function handleAssignTask(e) {
    e.preventDefault();
    if (!assignForm.requestId || !assignForm.technicianId) return pushToast("Select request and technician", "error");

    // NOTE: your Request model currently has no assigned_technician field.
    // This UI will update the request status to "In Progress" via the existing update endpoint.
    // To persist an assigned technician server-side you must add assigned_technician to the Request model and serializer.
    try {
      await api.patch(`/requests/${assignForm.requestId}/update/`, { status: "In Progress" });
      // refresh pending requests
      const r = await api.get("/requests/?status=Pending");
      setRequests(Array.isArray(r.data) ? r.data : []);
      setAssignForm({ requestId: "", technicianId: "" });
      pushToast("Request marked In Progress (assignment recorded locally). Backend support required to persist technician assignment.");
    } catch (err) {
      console.error("handleAssignTask", err);
      pushToast(err?.response?.data?.detail || "Failed to assign task", "error");
    }
  }

  /* ---------- UI Sections ---------- */

  const OverviewSection = () => (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          icon="•"
          label="Active Sensors"
          value={sensors.length}
          change="System sensors"
          trend="neutral"
        />
        <StatCard
          icon="•"
          label="Pending Requests"
          value={requests.length}
          change="Awaiting resolution"
          trend="neutral"
        />
        <StatCard
          icon="•"
          label="Total Users"
          value={citizens.length + technicians.length}
          change={`${citizens.length} citizens, ${technicians.length} technicians`}
          trend="neutral"
        />
      </div>

      <Card 
        title="System Statistics"
        subtitle="Key metrics overview"
        className="mt-6"
      >
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{reports.length}</div>
            <p className="text-sm text-gray-600 mt-1">Reports</p>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">{links.length}</div>
            <p className="text-sm text-gray-600 mt-1">Links</p>
          </div>
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <div className="text-2xl font-bold text-purple-600">{notifications.length}</div>
            <p className="text-sm text-gray-600 mt-1">Notifications</p>
          </div>
          <div className="text-center p-4 bg-orange-50 rounded-lg">
            <div className="text-2xl font-bold text-orange-600">{sensors.filter(s => s.is_active).length}</div>
            <p className="text-sm text-gray-600 mt-1">Active Sensors</p>
          </div>
        </div>
      </Card>

      <Card 
        title="Quick Actions"
        subtitle="System management shortcuts"
        className="mt-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button 
            onClick={() => setActiveSection("citizens")}
            variant="primary"
            fullWidth
          >
            Manage Citizens
          </Button>
          <Button 
            onClick={() => setActiveSection("technicians")}
            variant="primary"
            fullWidth
          >
            Manage Technicians
          </Button>
          <Button 
            onClick={() => setActiveSection("sensors")}
            variant="primary"
            fullWidth
          >
            Manage Sensors
          </Button>
        </div>
      </Card>
    </div>
  );

  const CitizensSection = () => {
    const strength = passwordStrength(userForm.password);
    const strengthLabel = ["Very weak", "Weak", "Okay", "Strong", "Very strong"][strength];
    return (
      <div className="space-y-6">
        <Card 
          title="Add New Citizen"
          subtitle="Create citizen account credentials"
          icon="•"
        >
          <form onSubmit={(e) => handleAddUser(e, "Citizen")} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input 
                label="Username" 
                value={userForm.username} 
                onChange={(e) => setUserForm((p) => ({ ...p, username: e.target.value }))} 
                placeholder="Enter username"
                icon="•"
                required
              />
              <Input 
                label="Email" 
                type="email"
                value={userForm.email} 
                onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))} 
                placeholder="Enter email address"
                icon="•"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Password <span className="text-red-500">*</span>
              </label>
              <input 
                type="password"
                required 
                value={userForm.password} 
                onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))} 
                placeholder="Set initial password (user can change later)"
                className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
              <div className="mt-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-semibold text-gray-600">Password strength:</span>
                  <span className={`text-xs font-bold ${
                    strength < 2 ? 'text-red-600' : strength < 3 ? 'text-yellow-600' : 'text-green-600'
                  }`}>
                    {strengthLabel}
                  </span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    style={{ width: `${(strength / 4) * 100}%` }} 
                    className={`h-full transition-all ${strength < 2 ? "bg-red-500" : strength < 3 ? "bg-yellow-500" : "bg-green-500"}`} 
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" variant="primary" size="lg" fullWidth>
                Create Citizen
              </Button>
            </div>
          </form>
        </Card>

        <Card 
          title="Delete Citizen"
          subtitle="Remove citizen account"
          icon="•"
        >
          <div className="space-y-4">
            <select 
              value={selectedCitizenId} 
              onChange={(e) => setSelectedCitizenId(e.target.value)} 
              className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500"
            >              <option value="">Select Citizen to delete</option>
              {citizens.map((c) => <option key={getId(c)} value={getId(c)}>{c.username} — {c.email}</option>)}
            </select>
            <Button 
              type="button" 
              onClick={handleDeleteCitizen}
              variant="danger"
              fullWidth
            >
              Delete Selected Citizen
            </Button>
          </div>
        </Card>

        <Card 
          title="Existing Citizens"
          subtitle={`${citizens.length} total citizens`}
          icon="•"
        >
          <div className="space-y-2">
            {citizens.length === 0 ? (
              <p className="text-gray-600 text-center py-8">No citizens found</p>
            ) : (
              citizens.map((c) => (
                <div key={getId(c)} className="flex justify-between items-center border-b border-gray-200 py-3 last:border-b-0">
                  <div>
                    <p className="font-semibold text-gray-900">{c.username}</p>
                    <p className="text-sm text-gray-600">{c.email}</p>
                  </div>
                  <span className="text-xs font-semibold px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full">
                    {c.role || "Citizen"}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    );
  };

  const TechniciansSection = () => {
    const strength = passwordStrength(userForm.password);
    const strengthLabel = ["Very weak", "Weak", "Okay", "Strong", "Very strong"][strength];
    return (
      <div className="space-y-6">
        <Card 
          title="Add New Technician"
          subtitle="Create technician account credentials"
          icon="•"
        >
          <form onSubmit={(e) => handleAddUser(e, "Technician")} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input 
                label="Username" 
                value={userForm.username} 
                onChange={(e) => setUserForm((p) => ({ ...p, username: e.target.value }))} 
                placeholder="Enter username"
                icon="•"
                required
              />
              <Input 
                label="Email" 
                type="email"
                value={userForm.email} 
                onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))} 
                placeholder="Enter email address"
                icon="•"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Password <span className="text-red-500">*</span>
              </label>
              <input 
                type="password"
                required 
                value={userForm.password} 
                onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))} 
                placeholder="Set initial password (user can change later)"
                className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
              <div className="mt-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-semibold text-gray-600">Password strength:</span>
                  <span className={`text-xs font-bold ${
                    strength < 2 ? 'text-red-600' : strength < 3 ? 'text-yellow-600' : 'text-green-600'
                  }`}>
                    {strengthLabel}
                  </span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    style={{ width: `${(strength / 4) * 100}%` }} 
                    className={`h-full transition-all ${strength < 2 ? "bg-red-500" : strength < 3 ? "bg-yellow-500" : "bg-green-500"}`} 
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" variant="primary" size="lg" fullWidth>
                Create Technician
              </Button>
            </div>
          </form>
        </Card>

        <Card 
          title="Delete Technician"
          subtitle="Remove technician account"
          icon="•"
        >
          <div className="space-y-4">
            <select 
              value={selectedTechnicianId} 
              onChange={(e) => setSelectedTechnicianId(e.target.value)} 
              className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-teal-500"
            >
              <option value="">Select Technician to delete</option>
              {technicians.map((t) => <option key={getId(t)} value={getId(t)}>{t.username} — {t.email}</option>)}
            </select>
            <Button 
              type="button" 
              onClick={handleDeleteTechnician}
              variant="danger"
              fullWidth
            >
              Delete Selected Technician
            </Button>
          </div>
        </Card>

        <Card 
          title="Existing Technicians"
          subtitle={`${technicians.length} total technicians`}
          icon="•"
        >
          <div className="space-y-2">
            {technicians.length === 0 ? (
              <p className="text-gray-600 text-center py-8">No technicians found</p>
            ) : (
              technicians.map((t) => (
                <div key={getId(t)} className="flex justify-between items-center border-b border-gray-200 py-3 last:border-b-0">
                  <div>
                    <p className="font-semibold text-gray-900">{t.username}</p>
                    <p className="text-sm text-gray-600">{t.email}</p>
                  </div>
                  <span className="text-xs font-semibold px-3 py-1 bg-teal-100 text-teal-700 rounded-full">
                    {t.role || "Technician"}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    );
  };

  const SensorsSection = () => (
    <div className="space-y-6">
      <Card 
        title="Add New Sensor"
        subtitle="Register a new sensor in the system"
        icon="•"
      >
        <form onSubmit={handleAddSensor} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input 
              label="Sensor ID"
              value={sensorForm.sensor_id} 
              onChange={(e) => setSensorForm((p) => ({ ...p, sensor_id: e.target.value }))} 
              placeholder="Enter unique sensor ID"
              icon="•"
              required
            />
            <Input 
              label="Sensor Type"
              value={sensorForm.sensor_type} 
              onChange={(e) => setSensorForm((p) => ({ ...p, sensor_type: e.target.value }))} 
              placeholder="e.g. Leakage, Pressure, Flow"
              icon="•"
              required
            />
          </div>

          <Input 
            label="Location"
            value={sensorForm.location} 
            onChange={(e) => setSensorForm((p) => ({ ...p, location: e.target.value }))} 
            placeholder="Address or location description"
            icon="•"
            required
          />

          <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg border-2 border-gray-200">
            <input 
              type="checkbox" 
              id="is-active"
              checked={sensorForm.is_active} 
              onChange={(e) => setSensorForm((p) => ({ ...p, is_active: e.target.checked }))}
              className="w-5 h-5 rounded cursor-pointer"
            />
            <label htmlFor="is-active" className="text-sm font-semibold text-gray-700 cursor-pointer">
              Active
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" variant="primary" size="lg" fullWidth>
              Add Sensor
            </Button>
          </div>
        </form>
      </Card>

      <Card 
        title="Delete Sensor"
        subtitle="Remove sensor from system"
        icon="•"
      >
        <div className="space-y-4">
          <select 
            value={selectedSensorId} 
            onChange={(e) => setSelectedSensorId(e.target.value)} 
            className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500"
          >
            <option value="">Select Sensor to delete</option>
            {sensors.map((s) => <option key={getId(s)} value={getId(s)}>{s.sensor_id || getId(s)} — {s.location}</option>)}
          </select>
          <Button 
            type="button" 
            onClick={handleDeleteSensor}
            variant="danger"
            fullWidth
          >
            Delete Selected Sensor
          </Button>
        </div>
      </Card>

      <Card 
        title="Existing Sensors"
        subtitle={`${sensors.length} total sensors, ${sensors.filter(s => s.is_active).length} active`}
        icon="•"
      >
        <div className="space-y-2">
          {sensors.length === 0 ? (
            <p className="text-gray-600 text-center py-8">No sensors found</p>
          ) : (
            sensors.map((s) => (
              <div key={getId(s)} className="flex justify-between items-center border-b border-gray-200 py-3 last:border-b-0">
                <div>
                  <p className="font-semibold text-gray-900">{s.sensor_id || getId(s)}</p>
                  <p className="text-sm text-gray-600">{s.sensor_type} • 📍 {s.location}</p>
                </div>
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                  s.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                }`}>
                  {s.is_active ? "Active" : "Inactive"}
                </span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );

  const RequestsSection = () => (
    <div className="space-y-6">
      <Card 
        title="Requests"
        subtitle="Backend accepts requests from citizens only"
        icon="📝"
      >
        <div className="p-4 bg-emerald-50 border-l-4 border-emerald-500 rounded">
          <p className="text-sm text-emerald-700">
            Requests are created by citizen accounts through the citizen dashboard. This section lets admins review and update existing requests.
          </p>
        </div>
      </Card>

      <Card 
        title="Update Request Status"
        subtitle="Modify status of existing requests"
        icon="•"
      >
        <div className="space-y-5">
          <select 
            value={selectedRequestId} 
            onChange={(e) => setSelectedRequestId(e.target.value)} 
            className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500"
          >
            <option value="">Select Request to update</option>
            {requests.map((r) => <option key={getId(r)} value={getId(r)}>{r.id || getId(r)} — {r.description?.slice(0,40)}</option>)}
          </select>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Button 
              type="button" 
              onClick={() => handleUpdateRequestStatus("In Progress")}
              variant="primary"
              fullWidth
            >
              Mark In Progress
            </Button>
            <Button 
              type="button" 
              onClick={() => handleUpdateRequestStatus("Resolved")}
              variant="success"
              fullWidth
            >
              Mark Resolved
            </Button>
            <Button 
              type="button" 
              onClick={() => handleUpdateRequestStatus("Pending")}
              variant="secondary"
              fullWidth
            >
              Mark Pending
            </Button>
          </div>
        </div>
      </Card>

      <Card 
        title="Pending Requests"
        subtitle={`${requests.length} total requests`}
        icon="•"
      >
        <div className="space-y-2">
          {requests.length === 0 ? (
            <p className="text-gray-600 text-center py-8">No pending requests</p>
          ) : (
            requests.map((r) => (
              <div key={getId(r)} className="flex justify-between items-start border-b border-gray-200 py-3 last:border-b-0">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold px-2 py-1 bg-emerald-100 text-emerald-700 rounded">
                      #{r.id || getId(r)}
                    </span>
                    <span className="text-xs font-semibold px-2 py-1 bg-yellow-100 text-yellow-700 rounded">
                      {r.status}
                    </span>
                  </div>
                  <p className="font-semibold text-gray-900">{r.description?.slice(0,60)}</p>
                  <p className="text-sm text-gray-600 mt-1">
                    👤 {r.citizen?.username || r.citizen?.email} • 📍 {r.location}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );

  const AssignSection = () => (
    <Card
      title="Assign Request to Technician"
      subtitle="Assign pending requests to technicians"
      icon="•"
    >
      <form onSubmit={handleAssignTask} className="space-y-5">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Select Request <span className="text-red-500">*</span>
          </label>
          <select 
            required 
            value={assignForm.requestId} 
            onChange={(e) => setAssignForm((p) => ({ ...p, requestId: e.target.value }))} 
            className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500"
          >
            <option value="">Select Request</option>
            {requests.map((r) => <option key={getId(r)} value={getId(r)}>{r.id || getId(r)} — {r.description?.slice(0,40)}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Select Technician <span className="text-red-500">*</span>
          </label>
          <select 
            required 
            value={assignForm.technicianId} 
            onChange={(e) => setAssignForm((p) => ({ ...p, technicianId: e.target.value }))} 
            className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500"
          >
            <option value="">Select Technician</option>
            {technicians.map((t) => <option key={getId(t)} value={getId(t)}>{t.username} — {t.email}</option>)}
          </select>
        </div>

        <div className="p-4 bg-emerald-50 border-l-4 border-emerald-500 rounded">
          <p className="text-sm text-emerald-700">
            <span className="font-semibold">Note:</span> This action will update the request status to "In Progress". Backend support for persistent technician assignment is required.
          </p>
        </div>

        <Button type="submit" variant="primary" size="lg" fullWidth>
          Mark In Progress & Assign
        </Button>
      </form>
    </Card>
  );

  const NotificationsSection = () => (
    <Card
      title="Notifications"
      subtitle={`${notifications.length} total notifications`}
      icon="•"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <select 
            value={selectedNotificationId} 
            onChange={(e) => setSelectedNotificationId(e.target.value)} 
            className="px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500"
          >            <option value="">Select Notification</option>
            {notifications.map((n) => <option key={getId(n)} value={getId(n)}>{n.message?.slice(0,60)} — {new Date(n.created_at).toLocaleString()}</option>)}
          </select>
          <Button 
            type="button" 
            onClick={markNotificationRead}
            variant="primary"
            fullWidth
          >
            Mark Selected as Read
          </Button>
        </div>

        <div className="space-y-2">
          {notifications.length === 0 ? (
            <p className="text-gray-600 text-center py-8">No notifications</p>
          ) : (
            notifications.map((n) => (
              <div 
                key={getId(n)} 
                className={`flex justify-between items-start border-b border-gray-200 py-3 last:border-b-0 transition-all ${
                  n.is_read ? 'opacity-60' : 'bg-blue-50 -mx-4 px-4'
                }`}
              >
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">{n.message}</p>
                  <p className="text-sm text-gray-600 mt-1">
                    📅 {new Date(n.created_at).toLocaleString()}
                  </p>
                </div>
                <span className={`text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap ml-4 ${
                  n.is_read ? 'bg-gray-100 text-gray-700' : 'bg-blue-100 text-blue-700'
                }`}>
                  {n.is_read ? "Read" : "Unread"}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </Card>
  );

  /* ---------- renderContent ---------- */
  function renderContent() {
    switch (activeSection) {
      case "overview": return <OverviewSection />;
      case "citizens": return <CitizensSection />;
      case "technicians": return <TechniciansSection />;
      case "sensors": return <SensorsSection />;
      case "requests": return <RequestsSection />;
      case "assign": return <AssignSection />;
      case "notifications": return <NotificationsSection />;
      default: return <OverviewSection />;
    }
  }

  /* ---------- Return main layout ---------- */
  return (
    <div className="flex min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <Toasts toasts={toasts} removeToast={removeToast} />

      {/* Professional Sidebar */}
      <aside className="w-72 bg-slate-900 text-white flex flex-col shadow-xl">
        <div className="p-6 border-b border-slate-800">
          <h1 className="text-2xl font-bold">Admin</h1>
          <p className="text-slate-300 text-sm mt-1">System Management</p>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {[
            { id: "overview", label: "Overview" },
            { id: "citizens", label: "Citizens" },
            { id: "technicians", label: "Technicians" },
            { id: "sensors", label: "Sensors" },
            { id: "requests", label: "Requests" },
            { id: "assign", label: "Assign Tasks" },
            { id: "notifications", label: "Notifications" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`block w-full text-left px-4 py-3 rounded-lg font-medium transition-all ${
                activeSection === item.id ? "bg-white text-slate-900 shadow-md" : "text-slate-200 hover:bg-slate-700/60"
              }`}
            >
              {item.label}
            </button>
          ))}

          <hr className="border-slate-800 my-4" />
          <button onClick={logout} className="block w-full text-left px-4 py-3 rounded-lg font-medium text-white hover:bg-red-500/20 transition-all">Logout</button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-8 py-4 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Administrator Dashboard</h1>
            <p className="text-sm text-gray-600 mt-1">Central control for water leak detection system</p>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 p-8 overflow-auto">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}








