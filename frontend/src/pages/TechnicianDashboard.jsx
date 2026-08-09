// src/pages/TechnicianDashboard.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Card from "../components/Card";
import Button from "../components/Button";
import Input from "../components/Input";
import StatCard from "../components/StatCard";

function Toasts({ toasts, removeToast }) {
  return (
    <div className="fixed right-4 top-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`px-4 py-2 rounded-lg shadow-lg text-white ${toast.type === "error" ? "bg-red-500" : "bg-green-500"}`}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="text-sm font-medium">{toast.message}</div>
            <button onClick={() => removeToast(toast.id)} className="text-xs opacity-80 hover:opacity-100">
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function getCookie(name) {
  if (!document.cookie) return null;
  const cookies = document.cookie.split(";").map((c) => c.trim());
  for (const cookie of cookies) {
    if (cookie.startsWith(name + "=")) return decodeURIComponent(cookie.split("=")[1]);
  }
  return null;
}

export default function TechnicianDashboard() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState([]);
  const [reports, setReports] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [toasts, setToasts] = useState([]);

  const [reportForm, setReportForm] = useState({ sensor_id: "", status: "Unverified", photo: null });
  const [selectedRequestIds, setSelectedRequestIds] = useState([]);
  const [notificationStatus, setNotificationStatus] = useState("Pending");
  const [notificationMessage, setNotificationMessage] = useState("");

  const api = axios.create({ baseURL: "/api", withCredentials: true });
  const _token = localStorage.getItem("access_token");
  if (_token) api.defaults.headers.common["Authorization"] = "Bearer " + _token;

  api.interceptors.request.use((cfg) => {
    const method = (cfg.method || "").toUpperCase();
    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      const csrftoken = getCookie("csrftoken");
      if (csrftoken) cfg.headers["X-CSRFToken"] = csrftoken;
    }
    return cfg;
  });

  const pushToast = (message, type = "success", timeout = 4000) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
    if (timeout > 0) setTimeout(() => setToasts((prev) => prev.filter((toast) => toast.id !== id)), timeout);
  };

  const removeToast = (id) => setToasts((prev) => prev.filter((toast) => toast.id !== id));

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_role");
    navigate("/login");
  };

  const getId = (item) => item?.id ?? item?._id ?? item?.sensor_id ?? "";

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      setLoading(true);
      try {
        const [jobsRes, reportsRes, sensorsRes, notificationsRes] = await Promise.allSettled([
        api.get("/requests/"),
          api.get("/reports/"),
          api.get("/sensors/"),
          api.get("/notifications/"),
        ]);
        if (!mounted) return;
        if (jobsRes.status === "fulfilled") {
          const allJobs = Array.isArray(jobsRes.value.data) ? jobsRes.value.data : [];
          setJobs(allJobs.filter((job) => job.status === "Pending"));
        }
        if (reportsRes.status === "fulfilled") setReports(Array.isArray(reportsRes.value.data) ? reportsRes.value.data : []);
        if (sensorsRes.status === "fulfilled") setSensors(Array.isArray(sensorsRes.value.data) ? sensorsRes.value.data : []);
        if (notificationsRes.status === "fulfilled") setNotifications(Array.isArray(notificationsRes.value.data) ? notificationsRes.value.data : []);
      } catch (err) {
        console.error(err);
        pushToast("Failed to load technician dashboard", "error");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => { mounted = false; };
  }, []);

  const handleReportPhotoChange = (event) => {
    setReportForm((prev) => ({ ...prev, photo: event.target.files?.[0] ?? null }));
  };

  const handleCreateReport = async (event) => {
    event.preventDefault();
    if (!reportForm.sensor_id.trim()) return pushToast("Select a sensor", "error");

    try {
      const payload = {
        sensor_id: Number(reportForm.sensor_id),
        status: reportForm.status,
      };

      const res = await api.post("/reports/create/", payload);
      setReports((prev) => [res.data, ...prev]);
      setReportForm({ sensor_id: "", status: "Unverified", photo: null });
      const input = document.getElementById("report-photo-input");
      if (input) input.value = "";
      pushToast("Report submitted successfully");
      setActiveSection("reports");
    } catch (err) {
      console.error(err);
      pushToast(err?.response?.data?.detail || "Failed to submit report", "error");
    }
  };

  const handleRequestMultiSelect = (event) => {
    const options = Array.from(event.target.options);
    setSelectedRequestIds(options.filter((option) => option.selected).map((option) => option.value));
  };

  const handleGenerateNotification = async (event) => {
    event.preventDefault();
    if (!selectedRequestIds.length) return pushToast("Select at least one request", "error");

    try {
      await api.post("/notifications/create/", {
        request_ids: selectedRequestIds.map((id) => (isNaN(Number(id)) ? id : Number(id))),
        status: notificationStatus,
        message: notificationMessage || null,
      });
      const notifRes = await api.get("/notifications/");
      setNotifications(Array.isArray(notifRes.data) ? notifRes.data : []);
      setSelectedRequestIds([]);
      setNotificationStatus("Pending");
      setNotificationMessage("");
      pushToast("Notification generated successfully");
    } catch (err) {
      console.error(err);
      pushToast(err?.response?.data?.detail || "Failed to generate notification", "error");
    }
  };

  const updateRequestStatus = async (jobId, status) => {
    if (!jobId) return pushToast("Select a job", "error");
    try {
      await api.patch(`/requests/${jobId}/update/`, { status });
      setJobs((prev) => prev.map((job) => (String(getId(job)) === String(jobId) ? { ...job, status } : job)));
      pushToast("Job status updated");
    } catch (err) {
      console.error(err);
      pushToast(err?.response?.data?.detail || "Failed to update job", "error");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col">
      <Toasts toasts={toasts} removeToast={removeToast} />
      <header className="bg-white border-b border-gray-200 px-8 py-4 shadow-sm flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Technician Dashboard</h1>
          <p className="text-sm text-gray-600 mt-1">Manage assignments, reports, and notifications.</p>
        </div>
        <Button variant="outline" onClick={logout} className="text-gray-900">
          Logout
        </Button>
      </header>

      <div className="flex flex-1">
        <aside className="w-72 bg-gradient-to-b from-emerald-900 to-emerald-800 text-white p-6 flex flex-col shadow-lg">
          <div className="mb-8">
            <h2 className="text-2xl font-bold">Technician</h2>
            <p className="text-teal-200 text-sm mt-1">Field Operations</p>
          </div>
          <nav className="flex-1 space-y-1">
            {[
              { id: "overview", label: "Overview" },
              { id: "requests", label: "Requests" },
              { id: "reports", label: "Reports" },
              { id: "sensors", label: "Sensors" },
              { id: "notifications", label: "Notifications" },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full text-left px-4 py-3 rounded-lg font-medium transition-all ${
                  activeSection === item.id
                    ? "bg-white text-teal-900 shadow-md"
                    : "text-teal-100 hover:bg-teal-500/30"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="border-t border-teal-600 pt-4 mt-4">
            <button onClick={logout} className="w-full flex items-center justify-center px-4 py-3 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-all">
              Logout
            </button>
          </div>
        </aside>

        <main className="flex-1 p-8 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-96">
              <div className="text-center">
                <div className="animate-spin text-4xl mb-4">⏳</div>
                <p className="text-gray-600 font-medium">Loading technician dashboard...</p>
              </div>
            </div>
          ) : (
            <>
              {activeSection === "overview" && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <StatCard icon="🛠️" label="Pending Jobs" value={jobs.length} change="Waiting for assignment" trend="neutral" />
                    <StatCard icon="📄" label="Reports" value={reports.length} change="Reported events" trend="neutral" />
                    <StatCard icon="📡" label="Sensors" value={sensors.length} change="Tracked sensors" trend="neutral" />
                  </div>

                  <Card title="Quick Actions" subtitle="Fast access to commonly used sections" className="mt-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Button onClick={() => setActiveSection("requests")} variant="primary" fullWidth>View Requests</Button>
                      <Button onClick={() => setActiveSection("reports")} variant="primary" fullWidth>Submit Report</Button>
                      <Button onClick={() => setActiveSection("notifications")} variant="secondary" fullWidth>Send Notification</Button>
                    </div>
                  </Card>
                </div>
              )}

              {activeSection === "requests" && (
                <Card title="Pending Requests" subtitle="Claim and update jobs" icon="📋">
                  <div className="space-y-3">
                    {jobs.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="text-4xl mb-2">📭</div>
                        <p className="text-gray-600">No pending requests at the moment.</p>
                      </div>
                    ) : (
                      jobs.map((job) => (
                        <div key={getId(job)} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                            <div>
                              <p className="font-semibold text-gray-900">#{getId(job)} — {job.description?.slice(0, 120) ?? "No description"}</p>
                              <p className="text-sm text-gray-600 mt-1">📍 {job.location ?? "Not specified"}</p>
                              <p className="text-sm text-gray-600">Status: {job.status ?? "Pending"}</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Button type="button" variant="primary" size="sm" onClick={() => updateRequestStatus(getId(job), "In Progress")}>Claim</Button>
                              <Button type="button" variant="secondary" size="sm" onClick={() => updateRequestStatus(getId(job), "Resolved")}>Resolve</Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              )}

              {activeSection === "reports" && (
                <Card title="Submit Leak Report" subtitle="Document a detected issue" icon="⚠️">
                  <form onSubmit={handleCreateReport} className="space-y-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Sensor <span className="text-red-500">*</span></label>
                      <select
                        value={reportForm.sensor_id}
                        onChange={(e) => setReportForm((prev) => ({ ...prev, sensor_id: e.target.value }))}
                        className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                        required
                      >
                        <option value="">Select sensor</option>
                        {sensors.map((sensor) => (
                          <option key={getId(sensor)} value={getId(sensor)}>
                            {sensor.sensor_id || getId(sensor)} — {sensor.location || "Unknown"}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Report Status</label>
                      <select
                        value={reportForm.status}
                        onChange={(e) => setReportForm((prev) => ({ ...prev, status: e.target.value }))}
                        className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                      >
                        <option value="Unverified">Unverified</option>
                        <option value="Verified">Verified</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-3">Photo (optional)</label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-emerald-500 transition-colors">
                        <div className="text-4xl mb-2">📸</div>
                        <p className="text-sm text-gray-600 mb-3">{reportForm.photo ? `✓ ${reportForm.photo.name}` : "No photo selected"}</p>
                        <input
                          id="report-photo-input"
                          type="file"
                          accept="image/*"
                          onChange={handleReportPhotoChange}
                          className="hidden"
                        />
                        <Button as="label" htmlFor="report-photo-input" variant="outline" size="sm" className="cursor-pointer">
                          Choose Photo
                        </Button>
                      </div>
                    </div>
                    <div className="flex gap-3 pt-4 flex-col sm:flex-row">
                      <Button type="submit" variant="primary" size="lg" fullWidth>
                        Submit Report
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="lg"
                        fullWidth
                        onClick={() => {
                          setReportForm({ sensor_id: "", status: "Unverified", photo: null });
                          const input = document.getElementById("report-photo-input");
                          if (input) input.value = "";
                        }}
                      >
                        Reset
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              {activeSection === "sensors" && (
                <Card title="Sensors" subtitle={`${sensors.length} sensors available`} icon="📡">
                  <div className="space-y-3">
                    {sensors.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="text-4xl mb-2">📭</div>
                        <p className="text-gray-600">No sensors available yet.</p>
                      </div>
                    ) : (
                      sensors.map((sensor) => (
                        <div key={getId(sensor)} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <p className="font-semibold text-gray-900">{sensor.name ?? sensor.sensor_id ?? getId(sensor)}</p>
                              <p className="text-sm text-gray-600 mt-1">Location: {sensor.location ?? "Unknown"}</p>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${sensor.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}`}>
                              {sensor.is_active ? "Active" : "Inactive"}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              )}

              {activeSection === "notifications" && (
                <div className="space-y-6">
                  <Card title="Generate Notification" subtitle="Send updates to citizens" icon="🔔">
                    <form onSubmit={handleGenerateNotification} className="space-y-5">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Select Request(s) <span className="text-red-500">*</span></label>
                        <select
                          multiple
                          size={6}
                          value={selectedRequestIds}
                          onChange={handleRequestMultiSelect}
                          className="w-full border-2 border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                        >
                          {jobs.length === 0 && <option disabled>No pending requests</option>}
                          {jobs.map((job) => (
                            <option key={getId(job)} value={getId(job)}>
                              #{getId(job)} — {job.description?.slice(0, 60)} ({job.location ?? "—"})
                            </option>
                          ))}
                        </select>
                        <p className="text-xs text-gray-600 mt-2">Hold Ctrl/Cmd to select multiple requests</p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">Status <span className="text-red-500">*</span></label>
                          <select
                            value={notificationStatus}
                            onChange={(event) => setNotificationStatus(event.target.value)}
                            className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                          >
                            <option value="Resolved">Resolved</option>
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                          </select>
                        </div>
                        <Input
                          label="Optional Message"
                          value={notificationMessage}
                          onChange={(event) => setNotificationMessage(event.target.value)}
                          placeholder="Custom message (optional)"
                        />
                      </div>
                      <div className="flex gap-3 pt-4 flex-col sm:flex-row">
                        <Button type="submit" variant="primary" size="lg" fullWidth>
                          Generate Notification
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="lg"
                          fullWidth
                          onClick={() => {
                            setSelectedRequestIds([]);
                            setNotificationStatus("Pending");
                            setNotificationMessage("");
                          }}
                        >
                          Reset
                        </Button>
                      </div>
                    </form>
                  </Card>

                  <Card title="Notifications" subtitle={`${notifications.length} total notifications`} icon="🔔">
                    <div className="space-y-3">
                      {notifications.length === 0 ? (
                        <div className="text-center py-12">
                          <div className="text-4xl mb-2">📭</div>
                          <p className="text-gray-600">No notifications available.</p>
                        </div>
                      ) : (
                        notifications.map((notification) => (
                          <div key={notification.id} className={`border border-gray-200 rounded-lg p-4 transition-all ${notification.is_read ? "opacity-60 bg-gray-50" : "bg-blue-50 border-blue-200"}`}>
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1">
                                <p className="font-semibold text-gray-900">{notification.message}</p>
                                <p className="text-sm text-gray-600 mt-1">🕐 {notification.created_at ? new Date(notification.created_at).toLocaleString() : ""}</p>
                              </div>
                              {!notification.is_read && (
                                <Button type="button" variant="primary" size="sm" onClick={() => {
                                  api.patch(`/notifications/${notification.id}/update/`, { is_read: true })
                                    .then(() => {
                                      setNotifications((prev) => prev.map((item) => item.id === notification.id ? { ...item, is_read: true } : item));
                                      pushToast("Notification marked read");
                                    })
                                    .catch((error) => {
                                      console.error(error);
                                      pushToast("Failed to mark notification read", "error");
                                    });
                                }}>
                                  Mark Read
                                </Button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </Card>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
