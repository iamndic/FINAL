// src/pages/LoginFixed.jsx
import { useState } from "react";
import axios from "axios";
import { useNavigate, useLocation, Link } from "react-router-dom";
import Button from "../components/Button";
import Input from "../components/Input";
import Card from "../components/Card";

// Uses JWT token endpoint at /api/token/
export default function Login() {
  const [form, setForm] = useState({ username: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!form.username.trim() || !form.password) {
      setError("Username and password are required");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post("/api/token/", { username: form.username.trim(), password: form.password });
      const { access, refresh } = res.data || {};
      if (access) {
        localStorage.setItem("access_token", access);
        if (refresh) localStorage.setItem("refresh_token", refresh);
        axios.defaults.headers.common["Authorization"] = "Bearer " + access;
        // fetch current user to determine role and redirect to role-specific dashboard
        try {
          const me = await axios.get('/api/users/me/');
          const role = (me.data?.role || '').toLowerCase();
          if (role) {
            localStorage.setItem('user_role', role);
            navigate(location.state?.from || `/${role}`);
          } else {
            navigate(location.state?.from || '/');
          }
        } catch (err) {
          console.error('Failed to fetch current user after login', err);
          navigate(location.state?.from || '/');
        }
      }
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo Section */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-emerald-600 to-teal-500 rounded-2xl mb-4">
            <span className="text-3xl">💧</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">WaterLeak</h1>
          <p className="text-gray-600 mt-2">Report and track water leaks in your community</p>
        </div>

        {/* Login Card */}
        <Card className="shadow-xl">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Welcome Back</h2>
            <p className="text-gray-600 text-sm mt-1">Sign in to your account to continue</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700 font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
                label="Username"
                type="text"
                value={form.username}
                onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
                placeholder="yourusername"
                required
              />

              <Input
                label="Password"
                type="password"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="yourpassword"
                required
              />

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-emerald-600" />
                <span className="text-gray-700">Remember me</span>
              </label>
              <Link to="/forgot-password" className="text-emerald-600 hover:text-emerald-700 font-semibold">Forgot password?</Link>
            </div>

            <Button
              type="submit"
              disabled={loading}
              fullWidth
              size="lg"
              className="mt-6"
            >
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-center text-gray-600 text-sm">
              Don't have an account?{" "}
              <Link to="/register" className="text-emerald-600 hover:text-emerald-700 font-semibold">
                Create one now
              </Link>
            </p>
          </div>
        </Card>

        {/* Feature Highlights */}
        <div className="mt-8 grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-2xl mb-2">📍</div>
            <p className="text-xs font-medium text-gray-700">Report Leaks</p>
          </div>
          <div className="text-center">
            <div className="text-2xl mb-2">📊</div>
            <p className="text-xs font-medium text-gray-700">Track Progress</p>
          </div>
          <div className="text-center">
            <div className="text-2xl mb-2">🤝</div>
            <p className="text-xs font-medium text-gray-700">Community Impact</p>
          </div>
        </div>
      </div>
    </div>
  );
}
