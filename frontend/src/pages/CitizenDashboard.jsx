// src/pages/CitizenDashboard.jsx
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
  for (const c of cookies) if (c.startsWith(name + "=")) return decodeURIComponent(c.split("=")[1]);
  return null;
}

export default function CitizenDashboard() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("overview");
  const [loading, setLoading] = useState(true);

  // Data state
  const [requests, setRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ description: "", location: "" });
  const [toasts, setToasts] = useState([]);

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

  const getId = (item) => item?.id ?? item?._id ?? "";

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

  /* ---------- Fetch Citizen Data ---------- */
  async function loadData() {
    setLoading(true);
    try {
      const [requestsRes, notificationsRes, profileRes] = await Promise.allSettled([
        api.get("/requests/"),
        api.get("/notifications/"),
        api.get("/users/me/"),
      ]);

      if (requestsRes.status === "fulfilled") setRequests(Array.isArray(requestsRes.value.data) ? requestsRes.value.data : []);
      if (notificationsRes.status === "fulfilled") setNotifications(Array.isArray(notificationsRes.value.data) ? notificationsRes.value.data : []);
      if (profileRes.status === "fulfilled") setProfile(profileRes.value.data);
    } catch (err) {
      console.error(err);
      pushToast("Failed to load dashboard data", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Handlers ---------- */
  const handleCreateRequest = async (event) => {
    event.preventDefault();
    if (!form.description.trim()) return pushToast("Please provide a description", "error");
    if (!form.location.trim()) return pushToast("Please provide the leak location", "error");

    try {
      const payload = {
        description: form.description.trim(),
        location: form.location.trim(),
      };

      const res = await api.post("/requests/create/", payload);
      setRequests((prev) => [res.data, ...prev]);
      setForm({ description: "", location: "" });
      pushToast("Water leak request submitted successfully! Technicians have been alerted.");
      setActiveSection("requests");
    } catch (err) {
      console.error(err);
      pushToast(err?.response?.data?.detail || "Failed to submit request", "error");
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
    } catch (err) {
      console.error(err);
      pushToast("Failed to update notification", "error");
    }
  };

  /* ---------- Sub-Sections ---------- */

  // Overview View
  const OverviewView = () => {
    const pendingCount = requests.filter((r) => r.status === "Pending").length;
    const inProgressCount = requests.filter((r) => r.status === "In Progress").length;
    const resolvedCount = requests.filter((r) => r.status === "Resolved").length;
    const unreadNotifs = notifications.filter((n) => !n.is_read).length;

    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            icon="📝"
            label="My Submitted Reports"
            value={requests.length}
            change={`${pendingCount} pending, ${inProgressCount} in progress`}
            trend="neutral"
          />
          <StatCard
            icon="✅"
            label="Resolved Issues"
            value={resolvedCount}
            change={`${resolvedCount} fixed successfully`}
            trend="up"
          />
          <StatCard
            icon="🔔"
            label="Notifications"
            value={notifications.length}
            change={`${unreadNotifs} unread updates`}
            trend={unreadNotifs > 0 ? "up" : "neutral"}
          />
        </div>

        <Card title="Quick Action Shortcuts" subtitle="Fast access to reporting and status tracking">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button onClick={() => setActiveSection("submit")} variant="primary" fullWidth>
              + Report New Water Leak
            </Button>
            <Button onClick={() => setActiveSection("requests")} variant="secondary" fullWidth>
              Track My Requests ({requests.length})
            </Button>
            <Button onClick={() => setActiveSection("profile")} variant="outline" fullWidth>
              View My Profile
            </Button>
          </div>
        </Card>
      </div>
    );
  };

  // Submit Request View
  const SubmitRequestView = () => (
    <Card title="Submit Water Leakage Complaint" subtitle="Help your municipal water authority fix leaks fast" icon="📝">
      <form onSubmit={handleCreateRequest} className="space-y-5">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Leakage Description <span className="text-red-500">*</span>
          </label>
          <textarea
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Describe where the leak is, how severe it appears, or any landmarks nearby..."
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all resize-none text-sm"
            rows={4}
            required
          />
        </div>

        <Input
          label="Street Address / Location"
          value={form.location}
          onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
          placeholder="e.g. Near Stone Town Market / Forodhani, Zanzibar"
          icon="📍"
          required
        />

        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 leading-relaxed">
          ℹ️ Once submitted, your report will be dispatched to on-duty field technicians and linked to our IoT water pressure
          monitors. You will receive notifications as work progresses.
        </div>

        <div className="flex gap-3 pt-2 flex-col sm:flex-row">
          <Button type="submit" variant="primary" size="lg" fullWidth>
            Submit Report to Municipal Board
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            onClick={() => setForm({ description: "", location: "" })}
          >
            Clear Form
          </Button>
        </div>
      </form>
    </Card>
  );

  // My Requests View
  const MyRequestsView = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-gray-900">My Water Leak Reports</h2>
          <p className="text-xs text-gray-500">Live repair progress and historical status</p>
        </div>
        <Button onClick={() => setActiveSection("submit")} variant="primary" size="sm">
          + New Report
        </Button>
      </div>

      <div className="space-y-4">
        {requests.length === 0 ? (
          <Card>
            <div className="text-center py-12">
              <div className="text-5xl mb-3">📭</div>
              <h3 className="text-lg font-bold text-gray-800">No Reports Submitted Yet</h3>
              <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
                Have you noticed a burst pipe, dripping valve, or low pressure? Submit a complaint to help your community.
              </p>
              <div className="mt-6">
                <Button onClick={() => setActiveSection("submit")} variant="primary">
                  Report a Water Leak
                </Button>
              </div>
            </div>
          </Card>
        ) : (
          requests.map((request) => {
            const isResolved = request.status === "Resolved";
            const isInProgress = request.status === "In Progress";

            return (
              <div
                key={getId(request)}
                className="border border-gray-200 rounded-2xl p-6 bg-white shadow-sm hover:shadow transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full">
                        Request #{getId(request)}
                      </span>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                          isResolved
                            ? "bg-green-100 text-green-800"
                            : isInProgress
                            ? "bg-blue-100 text-blue-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {request.status || "Pending"}
                      </span>
                    </div>
                  </div>
                  {request.created_at && (
                    <span className="text-xs text-gray-500">
                      📅 Submitted on {new Date(request.created_at).toLocaleString()}
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="font-bold text-gray-900 text-base">{request.description}</h4>
                  <p className="text-sm text-gray-600 mt-1 flex items-center gap-1">
                    <span>📍</span> <span>{request.location}</span>
                  </p>
                </div>

                {/* Progress Tracker Bar */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Resolution Timeline</p>
                  <div className="flex items-center justify-between relative text-xs font-semibold text-gray-700">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px]">
                        ✓
                      </span>
                      <span>1. Complaint Received</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                          isInProgress || isResolved ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {isInProgress || isResolved ? "✓" : "2"}
                      </span>
                      <span>2. Field Team Dispatched</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                          isResolved ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {isResolved ? "✓" : "3"}
                      </span>
                      <span>3. Leak Fixed & Verified</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  // Notifications View
  const NotificationsView = () => (
    <Card title="Activity & Repair Notifications" subtitle="Live updates on your water complaints" icon="🔔">
      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-2">📭</div>
            <p className="text-gray-500 font-medium">You have no notifications yet.</p>
          </div>
        ) : (
          notifications.map((notification) => (
            <div
              key={getId(notification)}
              className={`border border-gray-200 rounded-xl p-4 transition-all flex items-start justify-between gap-4 ${
                notification.is_read ? "opacity-60 bg-gray-50" : "bg-blue-50/80 border-blue-200 shadow-sm"
              }`}
            >
              <div>
                <p className="font-semibold text-gray-900 text-sm">{notification.message}</p>
                <p className="text-xs text-gray-500 mt-1">
                  🕐 {notification.created_at ? new Date(notification.created_at).toLocaleString() : "Recently"}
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
  );

  // Profile edit state
  const [profileForm, setProfileForm] = useState({ username: "", email: "", phone: "", password: "" });
  const [savingProfile, setSavingProfile] = useState(false);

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
      pushToast("Profile details updated successfully!");
    } catch (err) {
      console.error("handleUpdateProfile error", err);
      pushToast(err?.response?.data?.detail || err?.response?.data?.username?.[0] || "Failed to update profile", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  // My Profile View
  const ProfileView = () => (
    <div className="space-y-6">
      <Card title="Resident Account Profile" subtitle="Your registered citizen details" icon="👤">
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
              <span className="text-xs font-bold text-gray-500 uppercase">Account Role</span>
              <p className="font-bold text-emerald-700 text-lg mt-1">{profile?.role || "Citizen"}</p>
            </div>
          </div>
        </div>
      </Card>

      <Card title="Edit Details & Change Password" subtitle="Update your contact information or credentials" icon="⚙️">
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
      case "submit":
        return <SubmitRequestView />;
      case "requests":
        return <MyRequestsView />;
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
      <aside className="w-full lg:w-72 bg-gradient-to-b from-emerald-950 to-slate-900 text-white flex flex-col shadow-xl">
        <div className="p-6 border-b border-emerald-900/50">
          <div className="flex items-center gap-2">
            <span className="text-2xl">💧</span>
            <div>
              <h2 className="text-xl font-bold tracking-tight">WaterLeak</h2>
              <p className="text-emerald-400 text-xs font-semibold uppercase tracking-wider">Citizen Portal</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {[
            { id: "overview", label: "Overview", icon: "📊" },
            { id: "submit", label: "Report a Leak", icon: "➕" },
            { id: "requests", label: "My Requests", icon: "📋" },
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

          <hr className="border-emerald-900/40 my-4" />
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
              {activeSection === "submit" ? "Report a Leak" : activeSection.replace("_", " ")}
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">Zanzibar Community Water Network Monitoring</p>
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
                <p className="text-gray-600 font-medium text-sm">Loading your citizen dashboard...</p>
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
