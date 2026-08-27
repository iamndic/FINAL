// src/pages/TechnicianDashboard.jsx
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
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`px-4 py-2.5 rounded-lg shadow-lg text-white font-medium text-sm flex items-center justify-between gap-4 transition-all ${
            toast.type === "error" ? "bg-red-600" : "bg-teal-600"
          }`}
        >
          <span>{toast.message}</span>
          <button onClick={() => removeToast(toast.id)} className="opacity-80 hover:opacity-100 text-xs">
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
  for (const cookie of cookies) {
    if (cookie.startsWith(name + "=")) return decodeURIComponent(cookie.split("=")[1]);
  }
  return null;
}

export default function TechnicianDashboard() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("overview");
  const [loading, setLoading] = useState(true);

  // Data state
  const [allJobs, setAllJobs] = useState([]);
  const [reports, setReports] = useState([]);
  const [sensors, setSensors] = useState([]);
  const [links, setLinks] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [profile, setProfile] = useState(null);
  const [profileForm, setProfileForm] = useState({ username: "", email: "", phone: "", password: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [toasts, setToasts] = useState([]);


  // Forms
  const [reportForm, setReportForm] = useState({ sensor_id: "", status: "Unverified" });
  const [linkForm, setLinkForm] = useState({ report: "", request: "" });
  const [selectedRequestIds, setSelectedRequestIds] = useState([]);
  const [notificationStatus, setNotificationStatus] = useState("In Progress");
  const [notificationMessage, setNotificationMessage] = useState("");

  // Filters
  const [jobFilter, setJobFilter] = useState("Active"); // 'Active', 'Resolved', 'All'

  // Axios instance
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

  const getId = (item) => item?.id ?? item?._id ?? item?.sensor_id ?? "";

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

  /* ---------- Fetch Initial Data ---------- */
  async function loadData() {
    setLoading(true);
    try {
      const [jobsRes, reportsRes, sensorsRes, linksRes, notificationsRes, profileRes] = await Promise.allSettled([
        api.get("/requests/"),
        api.get("/reports/"),
        api.get("/sensors/"),
        api.get("/links/"),
        api.get("/notifications/"),
        api.get("/users/me/"),
      ]);

      if (jobsRes.status === "fulfilled") setAllJobs(Array.isArray(jobsRes.value.data) ? jobsRes.value.data : []);
      if (reportsRes.status === "fulfilled") setReports(Array.isArray(reportsRes.value.data) ? reportsRes.value.data : []);
      if (sensorsRes.status === "fulfilled") setSensors(Array.isArray(sensorsRes.value.data) ? sensorsRes.value.data : []);
      if (linksRes.status === "fulfilled") setLinks(Array.isArray(linksRes.value.data) ? linksRes.value.data : []);
      if (notificationsRes.status === "fulfilled") setNotifications(Array.isArray(notificationsRes.value.data) ? notificationsRes.value.data : []);
      if (profileRes.status === "fulfilled") setProfile(profileRes.value.data);
    } catch (err) {
      console.error(err);
      pushToast("Failed to load technician dashboard data", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (profile) {
      setProfileForm({
        username: profile.username || "",
        email: profile.email || "",
        phone: profile.phone || "",
        password: "",
      });
    }
  }, [profile]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const payload = {
        username: profileForm.username.trim(),
        email: profileForm.email.trim(),
        phone: profileForm.phone.trim() || null,
      };
      if (profileForm.password.trim()) {
        payload.password = profileForm.password.trim();
      }

      const res = await api.patch("/users/me/", payload);
      setProfile(res.data);
      setProfileForm((p) => ({ ...p, password: "" }));
      pushToast("Technician profile updated successfully!");
    } catch (err) {
      console.error("handleUpdateProfile error", err);
      pushToast(err?.response?.data?.detail || err?.response?.data?.username?.[0] || "Failed to update profile", "error");
    } finally {
      setSavingProfile(false);
    }
  };


  /* ---------- Actions ---------- */
  const updateRequestStatus = async (jobId, status) => {
    if (!jobId) return pushToast("Select a job", "error");
    try {
      await api.patch(`/requests/${jobId}/update/`, { status });
      setAllJobs((prev) => prev.map((job) => (String(getId(job)) === String(jobId) ? { ...job, status } : job)));
      pushToast(`Job #${jobId} status updated to ${status}`);
    } catch (err) {
      console.error(err);
      pushToast(err?.response?.data?.detail || "Failed to update job status", "error");
    }
  };

  const handleCreateReport = async (event) => {
    event.preventDefault();
    if (!reportForm.sensor_id) return pushToast("Please select a sensor", "error");

    try {
      const payload = {
        sensor_id: Number(reportForm.sensor_id),
        status: reportForm.status,
      };

      const res = await api.post("/reports/create/", payload);
      setReports((prev) => [res.data, ...prev]);
      setReportForm({ sensor_id: "", status: "Unverified" });
      pushToast("Leak report submitted successfully!");
    } catch (err) {
      console.error(err);
      pushToast(err?.response?.data?.detail || "Failed to submit report", "error");
    }
  };

  const handleCreateLink = async (event) => {
    event.preventDefault();
    if (!linkForm.report) return pushToast("Select a leak report", "error");
    if (!linkForm.request) return pushToast("Select a citizen request", "error");

    try {
      const payload = {
        report: Number(linkForm.report),
        request: Number(linkForm.request),
      };
      await api.post("/links/create/", payload);
      const linksRes = await api.get("/links/");
      setLinks(Array.isArray(linksRes.data) ? linksRes.data : []);
      setLinkForm({ report: "", request: "" });
      pushToast("Report linked to request successfully!");
    } catch (err) {
      console.error(err);
      pushToast(err?.response?.data?.detail || "Failed to link report to request", "error");
    }
  };

  const handleGenerateNotification = async (event) => {
    event.preventDefault();
    if (!selectedRequestIds.length) return pushToast("Select at least one request", "error");

    try {
      await api.post("/notifications/create/", {
        request_ids: selectedRequestIds.map((id) => Number(id)),
        status: notificationStatus,
        message: notificationMessage || null,
      });

      const [jobsRes, notifRes] = await Promise.all([api.get("/requests/"), api.get("/notifications/")]);
      setAllJobs(Array.isArray(jobsRes.data) ? jobsRes.data : []);
      setNotifications(Array.isArray(notifRes.data) ? notifRes.data : []);
      setSelectedRequestIds([]);
      setNotificationStatus("In Progress");
      setNotificationMessage("");
      pushToast("Notification broadcasted to citizen(s) successfully!");
    } catch (err) {
      console.error(err);
      pushToast(err?.response?.data?.detail || "Failed to generate notification", "error");
    }
  };

  const markNotificationRead = async (notificationId) => {
    if (!notificationId) return;
    try {
      await api.patch(`/notifications/${notificationId}/update/`, { is_read: true });
      setNotifications((prev) =>
        prev.map((item) => (String(getId(item)) === String(notificationId) ? { ...item, is_read: true } : item))
      );
      pushToast("Notification marked as read");
    } catch (error) {
      console.error(error);
      pushToast("Failed to mark notification read", "error");
    }
  };

  /* ---------- Sub-Views ---------- */

  // Overview
  const OverviewView = () => {
    const activeJobsCount = allJobs.filter((j) => j.status !== "Resolved").length;
    const resolvedJobsCount = allJobs.filter((j) => j.status === "Resolved").length;

    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            icon="🛠️"
            label="Active Field Jobs"
            value={activeJobsCount}
            change={`${allJobs.filter((j) => j.status === "In Progress").length} currently in progress`}
            trend="neutral"
          />
          <StatCard
            icon="📄"
            label="Leak Reports Logged"
            value={reports.length}
            change={`${reports.filter((r) => r.status === "Verified").length} verified leaks`}
            trend="neutral"
          />
          <StatCard
            icon="📡"
            label="Monitoring Sensors"
            value={sensors.length}
            change={`${sensors.filter((s) => s.is_active).length} online`}
            trend="neutral"
          />
        </div>

        <Card title="Technician Workflow Quick Access" subtitle="Navigate directly to operations">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button onClick={() => setActiveSection("requests")} variant="primary" fullWidth>
              View Jobs Queue ({activeJobsCount})
            </Button>
            <Button onClick={() => setActiveSection("reports")} variant="primary" fullWidth>
              Submit Leak Report
            </Button>
            <Button onClick={() => setActiveSection("links")} variant="secondary" fullWidth>
              Link Report ({links.length})
            </Button>
            <Button onClick={() => setActiveSection("notifications")} variant="secondary" fullWidth>
              Send Status Alert
            </Button>
          </div>
        </Card>
      </div>
    );
  };

  // Requests / Jobs Queue View
  const RequestsView = () => {
    const displayedJobs = allJobs.filter((j) => {
      if (jobFilter === "Active") return j.status !== "Resolved";
      if (jobFilter === "Resolved") return j.status === "Resolved";
      return true;
    });

    return (
      <div className="space-y-6">
        <Card title="Field Operations Work Orders" subtitle="Manage and resolve water leak incidents" icon="📋">
          <div className="flex gap-2 mb-4 flex-wrap">
            {[
              { id: "Active", label: `Active / Pending (${allJobs.filter((j) => j.status !== "Resolved").length})` },
              { id: "Resolved", label: `Resolved History (${allJobs.filter((j) => j.status === "Resolved").length})` },
              { id: "All", label: `All Work Orders (${allJobs.length})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setJobFilter(f.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  jobFilter === f.id ? "bg-teal-700 text-white shadow-sm" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {displayedJobs.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-4xl mb-2">📭</div>
                <p className="text-gray-500 font-medium">No work orders under '{jobFilter}' filter.</p>
              </div>
            ) : (
              displayedJobs.map((job) => (
                <div
                  key={getId(job)}
                  className="border border-gray-200 rounded-xl p-5 bg-white hover:shadow-sm transition-all"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-xs font-bold px-2.5 py-1 bg-teal-100 text-teal-800 rounded">
                          Job #{getId(job)}
                        </span>
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded ${
                            job.status === "Resolved"
                              ? "bg-green-100 text-green-800"
                              : job.status === "In Progress"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {job.status}
                        </span>
                      </div>
                      <p className="font-semibold text-gray-900 text-base mt-1">{job.description}</p>
                      <p className="text-sm text-gray-600 mt-1">📍 Location: {job.location}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        👤 Citizen: <span className="font-medium text-gray-700">{job.citizen?.username || "Resident"}</span>
                        {job.citizen?.phone ? ` • 📞 ${job.citizen.phone}` : ""}
                        {job.created_at ? ` • 📅 ${new Date(job.created_at).toLocaleString()}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {job.status !== "In Progress" && job.status !== "Resolved" && (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          onClick={() => updateRequestStatus(getId(job), "In Progress")}
                        >
                          Claim Job
                        </Button>
                      )}
                      {job.status !== "Resolved" && (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700"
                          onClick={() => updateRequestStatus(getId(job), "Resolved")}
                        >
                          Mark Resolved ✓
                        </Button>
                      )}
                      {job.status === "Resolved" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => updateRequestStatus(getId(job), "In Progress")}
                        >
                          Reopen Job
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setLinkForm((p) => ({ ...p, request: getId(job) }));
                          setActiveSection("links");
                        }}
                      >
                        Link Report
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

  // Reports View
  const ReportsView = () => (
    <div className="space-y-6">
      <Card title="Submit Field Leak Report" subtitle="Record physical inspection or sensor observation" icon="⚠️">
        <form onSubmit={handleCreateReport} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Sensor Hardware ID <span className="text-red-500">*</span>
              </label>
              <select
                value={reportForm.sensor_id}
                onChange={(e) => setReportForm((prev) => ({ ...prev, sensor_id: e.target.value }))}
                className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-teal-500 font-medium"
                required
              >
                <option value="">Select monitored sensor...</option>
                {sensors.map((sensor) => (
                  <option key={getId(sensor)} value={getId(sensor)}>
                    {sensor.sensor_id} ({sensor.sensor_type}) — {sensor.location}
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
                onChange={(e) => setReportForm((prev) => ({ ...prev, status: e.target.value }))}
                className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-teal-500 font-medium"
              >
                <option value="Unverified">Unverified (Automated / Incomplete)</option>
                <option value="Verified">Verified (Confirmed on site)</option>
              </select>
            </div>
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth>
            Submit Leak Report
          </Button>
        </form>
      </Card>

      <Card title="Logged Leakage Reports" subtitle={`${reports.length} total logged anomalies`} icon="📄">
        <div className="space-y-3">
          {reports.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No leakage reports logged yet.</p>
          ) : (
            reports.map((report) => (
              <div
                key={getId(report)}
                className="flex flex-col sm:flex-row sm:items-center justify-between border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-all gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-gray-900">Report #{getId(report)}</span>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                        report.status === "Verified" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {report.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700">
                    📡 Sensor: <span className="font-semibold">{report.sensor?.sensor_id || report.sensor_id || "Direct"}</span> (
                    {report.sensor?.location || "Unknown location"})
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    🕐 Detected: {report.detected_at ? new Date(report.detected_at).toLocaleString() : "Recently"}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setLinkForm((p) => ({ ...p, report: getId(report) }));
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

  // Links View
  const LinksView = () => (
    <div className="space-y-6">
      <Card title="Connect Sensor Report to Citizen Request" subtitle="Link IoT alarms to ground complaints" icon="🔗">
        <form onSubmit={handleCreateLink} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Select Leak Report <span className="text-red-500">*</span>
              </label>
              <select
                value={linkForm.report}
                onChange={(e) => setLinkForm((p) => ({ ...p, report: e.target.value }))}
                className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-teal-500 font-medium text-sm"
                required
              >
                <option value="">Choose Report...</option>
                {reports.map((rep) => (
                  <option key={getId(rep)} value={getId(rep)}>
                    Report #{getId(rep)} — {rep.sensor?.sensor_id || "Sensor"} ({rep.sensor?.location || "Location"}) [{rep.status}]
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Select Citizen Request <span className="text-red-500">*</span>
              </label>
              <select
                value={linkForm.request}
                onChange={(e) => setLinkForm((p) => ({ ...p, request: e.target.value }))}
                className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-teal-500 font-medium text-sm"
                required
              >
                <option value="">Choose Citizen Request...</option>
                {allJobs.map((req) => (
                  <option key={getId(req)} value={getId(req)}>
                    Job #{getId(req)} — {req.location} ({req.citizen?.username || "Citizen"}) [{req.status}]
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth>
            Establish Connection
          </Button>
        </form>
      </Card>

      <Card title="Active Incident Links" subtitle={`${links.length} cross-verified events`} icon="🔗">
        <div className="space-y-3">
          {links.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No linkages recorded yet.</p>
          ) : (
            links.map((link) => {
              const rep = link.report_details || reports.find((r) => getId(r) === link.report);
              const req = link.request_details || allJobs.find((j) => getId(j) === link.request);

              return (
                <div key={getId(link)} className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm space-y-3">
                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="text-sm font-bold text-gray-900">Link #{getId(link)}</span>
                    <span className="text-xs px-2.5 py-0.5 bg-teal-100 text-teal-800 rounded font-semibold">
                      Connected
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                      <p className="text-xs font-bold text-blue-900 uppercase">📡 Sensor Report #{link.report}</p>
                      <p className="text-gray-800 font-medium mt-1">
                        Sensor: {rep?.sensor?.sensor_id || rep?.sensor_id || "Sensor ID"}
                      </p>
                      <p className="text-xs text-gray-600">Location: {rep?.sensor?.location || "Area"}</p>
                      <p className="text-xs text-gray-500">Status: {rep?.status || "Unverified"}</p>
                    </div>

                    <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-100">
                      <p className="text-xs font-bold text-emerald-900 uppercase">📝 Citizen Request #{link.request}</p>
                      <p className="text-gray-800 font-medium mt-1">
                        Citizen: {req?.citizen?.username || "Resident"}
                      </p>
                      <p className="text-xs text-gray-600">Location: {req?.location || "Area"}</p>
                      <p className="text-xs text-gray-500">Status: {req?.status || "Pending"}</p>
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

  // Sensors View
  const SensorsView = () => (
    <Card title="Monitored Sensor Hardware" subtitle={`${sensors.length} sensors in network`} icon="📡">
      <div className="space-y-3">
        {sensors.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No sensors found in system.</p>
        ) : (
          sensors.map((sensor) => (
            <div
              key={getId(sensor)}
              className="flex flex-col sm:flex-row sm:items-center justify-between border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-all gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-bold text-gray-900">{sensor.sensor_id}</p>
                  <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-800 rounded font-semibold">
                    {sensor.sensor_type}
                  </span>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                      sensor.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {sensor.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-1">📍 Location: {sensor.location}</p>
                {sensor.registered_at && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    📅 Registered: {new Date(sensor.registered_at).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );

  // Notifications View
  const NotificationsView = () => (
    <div className="space-y-6">
      <Card title="Broadcast Notification to Citizens" subtitle="Send live repair updates to resident" icon="🔔">
        <form onSubmit={handleGenerateNotification} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Select Target Request(s) <span className="text-red-500">*</span>
            </label>
            <select
              multiple
              size={6}
              value={selectedRequestIds}
              onChange={(e) => {
                const options = Array.from(e.target.options);
                setSelectedRequestIds(options.filter((o) => o.selected).map((o) => o.value));
              }}
              className="w-full border-2 border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-teal-500 font-medium"
            >
              {allJobs.map((job) => (
                <option key={getId(job)} value={getId(job)}>
                  #{getId(job)} — {job.description?.slice(0, 60)} ({job.location}) [{job.status}]
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">Hold Ctrl/Cmd to select multiple requests.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Status Update <span className="text-red-500">*</span>
              </label>
              <select
                value={notificationStatus}
                onChange={(e) => setNotificationStatus(e.target.value)}
                className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-teal-500 font-medium"
              >
                <option value="In Progress">In Progress (Repair Ongoing)</option>
                <option value="Resolved">Resolved (Leak Repaired)</option>
                <option value="Pending">Pending (Inspection Scheduled)</option>
              </select>
            </div>
            <Input
              label="Custom Note for Resident"
              value={notificationMessage}
              onChange={(e) => setNotificationMessage(e.target.value)}
              placeholder="e.g. Main pipeline valve has been replaced."
            />
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth>
            Send Notification & Update Job
          </Button>
        </form>
      </Card>

      <Card title="Technician Inbox & Alerts" subtitle={`${notifications.length} alerts`} icon="🔔">
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No notifications available.</p>
          ) : (
            notifications.map((notification) => (
              <div
                key={getId(notification)}
                className={`border border-gray-200 rounded-lg p-4 transition-all flex items-start justify-between gap-4 ${
                  notification.is_read ? "opacity-60 bg-gray-50" : "bg-blue-50/80 border-blue-200"
                }`}
              >
                <div>
                  <p className="font-semibold text-gray-900">{notification.message}</p>
                  <p className="text-xs text-gray-600 mt-1">
                    🕐 {notification.created_at ? new Date(notification.created_at).toLocaleString() : "Recent"}
                  </p>
                </div>
                {!notification.is_read && (
                  <Button type="button" variant="primary" size="sm" onClick={() => markNotificationRead(getId(notification))}>
                    Mark Read
                  </Button>
                )}
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );

  // Profile View
  const ProfileView = () => (
    <div className="space-y-6">
      <Card title="Technician Account Profile" subtitle="Your registered staff credentials" icon="👤">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-xs font-bold text-gray-500 uppercase">Username</span>
              <p className="font-bold text-gray-900 text-lg mt-1">{profile?.username || "—"}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-xs font-bold text-gray-500 uppercase">Email Address</span>
              <p className="font-bold text-gray-900 text-lg mt-1">{profile?.email || "—"}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-xs font-bold text-gray-500 uppercase">Phone Number</span>
              <p className="font-bold text-gray-900 text-lg mt-1">{profile?.phone || "Not registered"}</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
              <span className="text-xs font-bold text-gray-500 uppercase">System Role</span>
              <p className="font-bold text-teal-700 text-lg mt-1">{profile?.role || "Technician"}</p>
            </div>
          </div>
        </div>
      </Card>

      <Card title="Edit Details & Change Password" subtitle="Update contact information or change password" icon="⚙️">
        <form onSubmit={handleUpdateProfile} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Input
              label="Username"
              value={profileForm.username}
              onChange={(e) => setProfileForm((p) => ({ ...p, username: e.target.value }))}
              placeholder="Username"
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={profileForm.email}
              onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="Email address"
              required
            />
            <Input
              label="Phone Number"
              type="tel"
              value={profileForm.phone}
              onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+255 77X XXX XXX"
            />
          </div>

          <div className="pt-2 border-t border-gray-100">
            <Input
              label="New Password (Leave blank to keep current password)"
              type="password"
              value={profileForm.password}
              onChange={(e) => setProfileForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="Enter new password (optional)"
            />
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth disabled={savingProfile}>
            {savingProfile ? "Saving changes..." : "Save Profile Changes"}
          </Button>
        </form>
      </Card>
    </div>
  );

  /* ---------- Content Router ---------- */
  function renderContent() {
    switch (activeSection) {
      case "overview":
        return <OverviewView />;
      case "requests":
        return <RequestsView />;
      case "reports":
        return <ReportsView />;
      case "links":
        return <LinksView />;
      case "sensors":
        return <SensorsView />;
      case "notifications":
        return <NotificationsView />;
      case "profile":
        return <ProfileView />;
      default:
        return <OverviewView />;
    }
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-slate-100">
      <Toasts toasts={toasts} removeToast={removeToast} />

      {/* Sidebar */}
      <aside className="w-full lg:w-72 bg-gradient-to-b from-teal-950 to-slate-900 text-white flex flex-col shadow-xl">
        <div className="p-6 border-b border-teal-900/50">
          <div className="flex items-center gap-2">
            <span className="text-2xl">💧</span>
            <div>
              <h2 className="text-xl font-bold tracking-tight">WaterLeak</h2>
              <p className="text-teal-400 text-xs font-semibold uppercase tracking-wider">Field Operations</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {[
            { id: "overview", label: "Overview", icon: "📊" },
            { id: "requests", label: "Work Orders", icon: "📋" },
            { id: "reports", label: "Submit Report", icon: "⚠️" },
            { id: "links", label: "Report Links", icon: "🔗" },
            { id: "sensors", label: "Sensors", icon: "📡" },
            { id: "notifications", label: "Notifications", icon: "🔔" },
            { id: "profile", label: "My Profile", icon: "👤" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all ${
                activeSection === item.id
                  ? "bg-teal-600 text-white shadow-lg shadow-teal-600/30"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}


          <hr className="border-teal-900/40 my-4" />
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-all"
          >
            <span>🚪</span>
            <span>Logout</span>
          </button>
        </nav>
      </aside>

      {/* Main Container */}
      <main className="flex-1 flex flex-col">
        <header className="bg-white border-b border-gray-200 px-8 py-4 shadow-sm flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 capitalize">
              {activeSection.replace("_", " ")} Management
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">Technician dispatch & inspection portal</p>
          </div>
          <Button variant="outline" size="sm" onClick={loadData} className="text-xs">
            ↻ Refresh Data
          </Button>
        </header>

        <div className="flex-1 p-8 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-96">
              <div className="text-center">
                <div className="animate-spin text-4xl mb-3">⏳</div>
                <p className="text-gray-600 font-medium text-sm">Loading field data...</p>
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
