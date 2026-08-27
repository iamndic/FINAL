// src/pages/ResetPassword.jsx
import { useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import Card from "../components/Card";
import Button from "../components/Button";
import Input from "../components/Input";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const uid = searchParams.get("uid") || "";
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  function passwordStrength(p) {
    let score = 0;
    if (p.length >= 6) score++;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    return score;
  }

  const strength = passwordStrength(password);
  const strengthLabels = ["Weak", "Medium", "Good", "Strong"];

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!uid || !token) {
      setError("Missing or invalid password reset link credentials. Please request a new link.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please ensure both fields are identical.");
      return;
    }

    setLoading(true);
    try {
      await axios.post("/api/auth/reset-password/", {
        uid,
        token,
        new_password: password,
      });
      setSuccess(true);
    } catch (err) {
      console.error("Reset password error", err);
      setError(err?.response?.data?.detail || "Failed to reset password. Link may be invalid or expired.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[85vh] bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-emerald-600 to-teal-500 rounded-2xl mb-4 shadow-lg shadow-emerald-600/20">
            <span className="text-3xl">🔒</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Set New Password</h1>
          <p className="text-gray-600 text-sm mt-2">Create a secure new password for your account</p>
        </div>

        <Card className="shadow-xl border border-gray-100 p-6 sm:p-8">
          {success ? (
            <div className="text-center space-y-5">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
                ✓
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Password Changed!</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Your password has been successfully updated. You can now log into the WaterLeak platform with your new password.
              </p>

              <div className="pt-4">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => navigate("/login")}
                >
                  Sign In to Dashboard →
                </Button>
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Reset Credentials</h2>
                <p className="text-gray-600 text-sm mt-1">
                  Enter your new password below. Use the eye icon to view or confirm your input.
                </p>
              </div>

              {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-700 font-medium">{error}</p>
                </div>
              )}

              {!uid || !token ? (
                <div className="text-center py-6 space-y-4">
                  <p className="text-sm text-amber-700 bg-amber-50 p-4 rounded-xl border border-amber-200">
                    ⚠️ No valid reset token detected in URL. Please use the reset link sent to your email/phone or request a new one.
                  </p>
                  <Link to="/forgot-password">
                    <Button variant="primary" fullWidth>
                      Request Password Reset
                    </Button>
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <Input
                      label="New Password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter new password"
                      required
                    />
                    {password && (
                      <div className="mt-2 flex items-center justify-between text-xs font-semibold">
                        <span className="text-gray-500">Security strength:</span>
                        <span className={strength >= 3 ? "text-emerald-600 font-bold" : "text-amber-600 font-bold"}>
                          {strengthLabels[strength - 1] || "Too short"}
                        </span>
                      </div>
                    )}
                  </div>

                  <Input
                    label="Confirm New Password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password to confirm"
                    required
                  />

                  <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
                    {loading ? "Updating password..." : "Confirm & Save New Password"}
                  </Button>

                  <div className="text-center pt-2">
                    <Link to="/login" className="text-xs text-gray-500 hover:text-gray-800 font-medium">
                      Cancel & Return to Login
                    </Link>
                  </div>
                </form>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
