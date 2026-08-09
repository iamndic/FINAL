import { Link } from "react-router-dom";
import Card from "../components/Card";

// Registration is handled by the backend / administrators in the current leakage_system.
// The backend does not expose a public registration endpoint; users should be created/verified by admins.
export default function Register() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Card className="text-center shadow-xl p-8">
          <div className="text-5xl mb-4">💧</div>
          <h2 className="text-2xl font-bold text-gray-900">Self-registration is disabled</h2>
          <p className="text-gray-600 mt-3">Accounts are created and verified by administrators in this deployment.</p>
          <p className="text-sm text-gray-500 mt-4">If you need an account, please contact the system administrator.</p>

          <div className="mt-6">
            <Link to="/contact" className="inline-block bg-emerald-600 text-white px-4 py-2 rounded hover:bg-emerald-700 transition">Contact Admin</Link>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-center text-gray-600 text-sm">
              Already have an account?{" "}
              <Link to="/login" className="text-emerald-600 hover:text-emerald-700 font-semibold">Sign in</Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
