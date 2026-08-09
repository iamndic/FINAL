// src/components/SystemStatsCard.jsx
import { useEffect, useState } from "react";
import axios from "axios";

function getCookie(name) {
  if (!document.cookie) return null;
  const cookies = document.cookie.split(";").map((c) => c.trim());
  for (const c of cookies)
    if (c.startsWith(name + "=")) return decodeURIComponent(c.split("=")[1]);
  return null;
}

export default function SystemStatsCard() {
  const [counts, setCounts] = useState({ requests: 0, sensors: 0, notifications: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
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

    async function fetchCounts() {
      setLoading(true);
      try {
        const [rRes, sRes, nRes] = await Promise.allSettled([
          api.get("/requests/"),
          api.get("/sensors/"),
          api.get("/notifications/"),
        ]);
        if (!mounted) return;
        setCounts({
          requests: rRes.status === "fulfilled" && Array.isArray(rRes.value.data) ? rRes.value.data.length : 0,
          sensors: sRes.status === "fulfilled" && Array.isArray(sRes.value.data) ? sRes.value.data.length : 0,
          notifications: nRes.status === "fulfilled" && Array.isArray(nRes.value.data) ? nRes.value.data.length : 0,
        });
      } catch (err) {
        console.error("fetchCounts", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchCounts();
    const interval = setInterval(fetchCounts, 60000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="bg-white rounded-lg shadow p-4 mb-6">
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">System Summary</div>
        <div className="text-xs text-gray-500">{loading ? "…" : "Live"}</div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-4">
        <div className="text-center">
          <div className="text-xs text-gray-500">Requests</div>
          <div className="text-lg font-semibold">{counts.requests}</div>
        </div>
        <div className="text-center">
          <div className="text-xs text-gray-500">Sensors</div>
          <div className="text-lg font-semibold">{counts.sensors}</div>
        </div>
        <div className="text-center">
          <div className="text-xs text-gray-500">Notifications</div>
          <div className="text-lg font-semibold">{counts.notifications}</div>
        </div>
      </div>
    </div>
  );
}
