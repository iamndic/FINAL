// src/pages/CitizenDashboard.jsx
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
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-2 rounded-lg shadow-lg text-white ${
            t.type === "error" ? "bg-red-500" : "bg-green-500"
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="text-sm font-medium">{t.message}</div>
            <button onClick={() => removeToast(t.id)} className="text-xs opacity-80 hover:opacity-100">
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
  for (const c of cookies) if (c.startsWith(name + "=")) return decodeURIComponent(c.split("=")[1]);
  return null;
}

export default function CitizenDashboard() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [form, setForm] = useState({ description: "", location: "", photo: null });
  const [toasts, setToasts] = useState([]);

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
    setToasts((items) => [...items, { id, message, type }]);
    if (timeout > 0) setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), timeout);
  };

  const removeToast = (id) => setToasts((items) => items.filter((item) => item.id !== id));

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_role");
    navigate("/login");
  };

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      setLoading(true);
      try {
        const [requestsRes, notificationsRes] = await Promise.allSettled([
          api.get("/requests/"),
          api.get("/notifications/"),
        ]);

        if (!mounted) return;
        if (requestsRes.status === "fulfilled") setRequests(Array.isArray(requestsRes.value.data) ? requestsRes.value.data : []);
        if (notificationsRes.status === "fulfilled") setNotifications(Array.isArray(notificationsRes.value.data) ? notificationsRes.value.data : []);
      } catch (err) {
        console.error(err);
        pushToast("Failed to load dashboard data", "error");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => { mounted = false; };
  }, []);

  const handleRequestPhotoChange = (event) => {
    setForm((prev) => ({ ...prev, photo: event.target.files?.[0] ?? null }));
  };

  const handleCreateRequest = async (event) => {
    event.preventDefault();
    if (!form.description.trim()) return pushToast("Description required", "error");
    if (!form.location.trim()) return pushToast("Location required", "error");

    try {
      const payload = {
        description: form.description.trim(),
        location: form.location.trim(),
      };

      const res = await api.post("/requests/create/", payload);
      setRequests((prev) => [res.data, ...prev]);
      setForm({ description: "", location: "", photo: null });
      const fileInput = document.getElementById("request-photo-input");
      if (fileInput) fileInput.value = "";
      pushToast("Request submitted successfully");
      setActiveSection("requests");
    } catch (err) {
      console.error(err);
      pushToast(err?.response?.data?.detail || "Failed to submit request", "error");
    }
  };

  const markNotificationRead = async (notificationId) => {
    if (!notificationId) return pushToast("Select a notification", "error");
    try {
      await api.patch(`/notifications/${notificationId}/update/`, { is_read: true });
      setNotifications((prev) => prev.map((item) => item.id === notificationId ? { ...item, is_read: true } : item));
      pushToast("Notification marked read");
    } catch (err) {
      console.error(err);
      pushToast(err?.response?.data?.detail || "Failed to update notification", "error");
    }
  };

  const getId = (item) => item?.id ?? item?._id ?? "";

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col">
      <Toasts toasts={toasts} removeToast={removeToast} />

      <header className="bg-white border-b border-gray-200 px-8 py-4 shadow-sm flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Citizen Dashboard</h1>
          <p className="text-sm text-gray-600 mt-1">Manage your water leak reports and updates.</p>
        </div>
        <Button variant="outline" onClick={logout} className="text-gray-900">
          Logout
        </Button>
      </header>

      <div className="flex flex-1">
        <aside className="w-72 bg-gradient-to-b from-emerald-900 to-emerald-800 text-white p-6 flex flex-col shadow-lg">
          <div className="mb-8">
            <h2 className="text-2xl font-bold">My Dashboard</h2>
            <p className="text-slate-300 text-sm mt-1">Citizen Portal</p>
          </div>

          <nav className="flex-1 space-y-1">
            {[
              { id: "overview", label: "Overview" },
              { id: "requests", label: "My Requests" },
              { id: "notifications", label: "Notifications" },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`block w-full text-left px-4 py-3 rounded-lg font-medium transition-all ${
                  activeSection === item.id
                    ? "bg-white text-slate-900 shadow-md"
                    : "text-slate-200 hover:bg-slate-700/60"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="border-t border-slate-700 pt-4 mt-4">
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center justify-center px-4 py-3 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-all"
            >
              Logout
            </button>
          </div>
        </aside>

        <main className="flex-1 p-8 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-96">
              <div className="text-center">
                <div className="animate-spin text-4xl mb-4">⏳</div>
                <p className="text-gray-600 font-medium">Loading your dashboard…</p>
              </div>
            </div>
          ) : (
            <>
              {activeSection === "overview" && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <StatCard icon="📝" label="My Requests" value={requests.length} change={`${requests.length} submitted`} trend="neutral" />
                    <StatCard icon="🔔" label="Notifications" value={notifications.length} change={`${notifications.filter((n) => !n.is_read).length} unread`} trend="up" />
                    <StatCard icon="📌" label="Recent Activity" value={requests.length + notifications.length} change="Requests + updates" trend="neutral" />
                  </div>

                  <Card title="Quick Actions" subtitle="Manage your water leak reports" className="mt-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Button onClick={() => setActiveSection("requests")} variant="primary" fullWidth>
                        Submit Request
                      </Button>
                      <Button onClick={() => setActiveSection("notifications")} variant="secondary" fullWidth>
                        View Notifications
                      </Button>
                      <Button onClick={() => setActiveSection("overview")} variant="outline" fullWidth>
                        Refresh
                      </Button>
                    </div>
                  </Card>
                </div>
              )}

              {activeSection === "requests" && (
                <div className="space-y-6">
                  <Card title="Submit New Request" subtitle="Report a water leak or issue" icon="📝">
                    <form onSubmit={handleCreateRequest} className="space-y-5">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Description <span className="text-red-500">*</span></label>
                        <textarea
                          value={form.description}
                          onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                          placeholder="Describe the water leak or issue in detail..."
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all resize-none"
                          rows={4}
                        />
                      </div>

                      <Input
                        label="Location"
                        value={form.location}
                        onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                        placeholder="Enter location or address"
                        icon="📍"
                        required
                      />

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">Photo (optional)</label>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-emerald-500 transition-colors">
                          <div className="text-4xl mb-2">📸</div>
                          <p className="text-sm text-gray-600 mb-3">{form.photo ? `✓ ${form.photo.name}` : "No photo selected"}</p>
                          <input
                            id="request-photo-input"
                            type="file"
                            accept="image/*"
                            onChange={handleRequestPhotoChange}
                            className="hidden"
                          />
                          <Button as="label" htmlFor="request-photo-input" variant="outline" size="sm" className="cursor-pointer">
                            Choose Photo
                          </Button>
                        </div>
                      </div>

                      <div className="flex gap-3 pt-4 flex-col sm:flex-row">
                        <Button type="submit" variant="primary" size="lg" fullWidth>
                          Submit Request
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="lg"
                          fullWidth
                          onClick={() => {
                            setForm({ description: "", location: "", photo: null });
                            const fileInput = document.getElementById("request-photo-input");
                            if (fileInput) fileInput.value = "";
                          }}
                        >
                          Reset
                        </Button>
                      </div>
                    </form>
                  </Card>

                  <Card title="My Requests" subtitle={`${requests.length} total requests`} icon="📋">
                    <div className="space-y-3">
                      {requests.length === 0 ? (
                        <div className="text-center py-12">
                          <div className="text-4xl mb-2">📭</div>
                          <p className="text-gray-600">No requests found. Submit one to get started!</p>
                        </div>
                      ) : (
                        requests.map((request) => (
                          <div key={getId(request)} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="text-xs font-semibold px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full">#{getId(request)}</span>
                                  <span className={`text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap ${
                                    request.status === "Resolved" ? "bg-green-100 text-green-700" : request.status === "Pending" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"
                                  }`}>{request.status ?? "Pending"}</span>
                                </div>
                                <p className="font-semibold text-gray-900">{request.description?.slice(0, 120) ?? "No description"}</p>
                                <p className="text-sm text-gray-600 mt-1">📍 {request.location ?? "—"}</p>
                              </div>
                              <div className="flex gap-2 items-start">
                                {request.photo_url && (
                                  <Button as="a" href={request.photo_url} target="_blank" rel="noreferrer" variant="outline" size="sm">
                                    View Photo
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </Card>
                </div>
              )}

              {activeSection === "notifications" && (
                <Card title="Notifications" subtitle="Stay updated on your requests" icon="🔔">
                  <div className="space-y-3">
                    {notifications.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="text-4xl mb-2">📭</div>
                        <p className="text-gray-600">No notifications yet</p>
                      </div>
                    ) : (
                      notifications.map((notification) => (
                        <div key={notification.id} className={`border border-gray-200 rounded-lg p-4 transition-all ${notification.is_read ? "opacity-60 bg-gray-50" : "bg-blue-50 border-blue-200"}`}>
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <p className="font-semibold text-gray-900">{notification.message}</p>
                              <p className="text-sm text-gray-600 mt-1">🕐 {notification.created_at ? new Date(notification.created_at).toLocaleString() : ""}</p>
                              {notification.related_request_id && (
                                <p className="text-xs text-gray-600 mt-1">Request: #{notification.related_request_id}</p>
                              )}
                            </div>
                            {!notification.is_read && (
                              <Button type="button" variant="primary" size="sm" onClick={() => markNotificationRead(notification.id)}>
                                Mark Read
                              </Button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
