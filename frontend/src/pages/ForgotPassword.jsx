// src/pages/ForgotPassword.jsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import Card from "../components/Card";
import Button from "../components/Button";
import Input from "../components/Input";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successData, setSuccessData] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!identifier.trim()) {
      setError("Please enter your email, phone number, or username.");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post("/api/auth/forgot-password/", {
        identifier: identifier.trim(),
        delivery_method: deliveryMethod,
      });
      setSuccessData(res.data);
    } catch (err) {
      console.error("Forgot password error", err);
      setError(err?.response?.data?.detail || "Failed to process password recovery request.");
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
            <span className="text-3xl">🔑</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Account Recovery</h1>
          <p className="text-gray-600 text-sm mt-2">Reset your WaterLeak system password</p>
        </div>

        <Card className="shadow-xl border border-gray-100 p-6 sm:p-8">
          {successData ? (
            <div className="text-center space-y-5">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto text-2xl">
                ✓
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Recovery Link Dispatched</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                {successData.detail}
              </p>

              {successData.reset_url && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-left space-y-2">
                  <p className="text-xs font-bold text-emerald-900 uppercase">Verification & Reset Link:</p>
                  <p className="text-xs text-gray-700 break-all font-mono bg-white p-2.5 rounded border border-emerald-200">
                    {window.location.origin}{successData.reset_url}
                  </p>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    fullWidth
                    onClick={() => navigate(successData.reset_url)}
                  >
                    Open Reset Password Form →
                  </Button>
                </div>
              )}

              <div className="pt-4 border-t border-gray-200">
                <Link to="/login" className="text-sm text-emerald-700 hover:text-emerald-800 font-semibold">
                  ← Back to Login
                </Link>
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Forgot Password?</h2>
                <p className="text-gray-600 text-sm mt-1">
                  Enter your registered details to receive a recovery link via Email or SMS.
                </p>
              </div>

              {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-700 font-medium">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <Input
                  label="Registered Email, Phone, or Username"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. fatma@example.com or +255 77X XXX XXX"
                  icon="👤"
                  required
                />

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Preferred Reset Delivery Channel
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label
                      className={`flex items-center justify-center gap-2 p-3 border-2 rounded-xl cursor-pointer text-sm font-semibold transition-all ${
                        deliveryMethod === "email"
                          ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                          : "border-gray-200 hover:border-gray-300 text-gray-700"
                      }`}
                    >
                      <input
                        type="radio"
                        name="delivery"
                        value="email"
                        checked={deliveryMethod === "email"}
                        onChange={() => setDeliveryMethod("email")}
                        className="hidden"
                      />
                      <span>📧 Email</span>
                    </label>

                    <label
                      className={`flex items-center justify-center gap-2 p-3 border-2 rounded-xl cursor-pointer text-sm font-semibold transition-all ${
                        deliveryMethod === "phone"
                          ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                          : "border-gray-200 hover:border-gray-300 text-gray-700"
                      }`}
                    >
                      <input
                        type="radio"
                        name="delivery"
                        value="phone"
                        checked={deliveryMethod === "phone"}
                        onChange={() => setDeliveryMethod("phone")}
                        className="hidden"
                      />
                      <span>📱 SMS Phone</span>
                    </label>
                  </div>
                </div>

                <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
                  {loading ? "Sending link..." : "Send Reset Link"}
                </Button>

                <div className="text-center pt-3">
                  <Link to="/login" className="text-sm text-gray-600 hover:text-emerald-700 font-medium">
                    Remember your password? <span className="text-emerald-700 font-bold">Sign in</span>
                  </Link>
                </div>
              </form>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
