// src/pages/HomeDashboard.jsx
import { Link } from "react-router-dom";
import Button from "../components/Button";
import Card from "../components/Card";
import StatCard from "../components/StatCard";

export default function HomeDashboard() {
  const token = localStorage.getItem("access_token");
  const userRole = (localStorage.getItem('user_role') || 'citizen').toLowerCase();

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-500 to-lime-400 text-black py-20 md:py-32">
        <div className="absolute inset-0 opacity-10">
          <svg className="absolute left-0 top-1/2 transform -translate-y-1/2" width="404" height="784" fill="none" viewBox="0 0 404 784">
            <defs>
              <pattern id="5d0dd344-b041-4d26-bec4-8d33ea57ec9d" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                <rect x="0" y="0" width="4" height="4" className="text-emerald-200" fill="currentColor"></rect>
              </pattern>
            </defs>
            <rect width="404" height="784" fill="url(#5d0dd344-b041-4d26-bec4-8d33ea57ec9d)"></rect>
          </svg>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="z-10">
              <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-6 text-black">
                Report & Resolve Water Leaks in Your Community
              </h1>
              <p className="text-lg text-black/80 mb-8 max-w-lg">
                WaterLeak is a smart system that helps communities quickly identify, report, and fix water leakage incidents. Save water, save money, protect infrastructure.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                {token ? (
                  <>
                    <Link to={`/${userRole || 'citizen'}`}>
                      <Button size="lg" variant="primary" className="bg-white text-emerald-800 hover:bg-emerald-50">
                        Go to Dashboard →
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/register">
                      <Button size="lg" variant="primary" className="bg-emerald-600 text-white hover:bg-emerald-700">
                        Get Started →
                      </Button>
                    </Link>
                    <Link to="/login">
                      <Button size="lg" variant="outline" className="border-white text-black hover:bg-white/90">
                        Sign In
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Right Illustration */}
            <div className="z-10 hidden md:block">
              <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 border border-white/20">
                <svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
                  <defs>
                    <linearGradient id="waterGradient" x1="0" x2="1">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
                      <stop offset="100%" stopColor="#ffffff" stopOpacity="0.3" />
                    </linearGradient>
                  </defs>
                  <circle cx="150" cy="100" r="60" fill="url(#waterGradient)" stroke="white" strokeWidth="2" />
                  <path d="M 100 160 Q 150 130 200 160 L 220 220 Q 150 240 80 220 Z" fill="url(#waterGradient)" stroke="white" strokeWidth="2" />
                  <g opacity="0.6">
                    <circle cx="80" cy="200" r="8" fill="white" />
                    <circle cx="150" cy="210" r="6" fill="white" />
                    <circle cx="220" cy="205" r="7" fill="white" />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-gray-50 py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            <StatCard
              icon="💧"
              label="Water Leaks Reported"
              value="2,547"
              change="↑ 234 this month"
              trend="up"
            />
            <StatCard
              icon="✓"
              label="Leaks Resolved"
              value="2,189"
              change="↑ 89% success rate"
              trend="up"
            />
            <StatCard
              icon="🌿"
              label="Active Technicians"
              value="156"
              change="Serving 42 communities"
              trend="neutral"
            />
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 md:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">How It Works</h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Three simple steps to report and fix water leaks in your community
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* Step 1 */}
          <Card className="text-center hoverable">
            <div className="text-5xl mb-4">📍</div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Report a Leak</h3>
            <p className="text-gray-600">
              Citizens easily report water leaks with location details and optional photos for quick identification.
            </p>
            <div className="mt-4 text-emerald-600 font-semibold">Step 1</div>
          </Card>

          {/* Step 2 */}
          <Card className="text-center hoverable">
            <div className="text-5xl mb-4">🔧</div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Technicians Fix It</h3>
            <p className="text-gray-600">
              Qualified technicians claim reports and coordinate repairs with real-time status updates.
            </p>
            <div className="mt-4 text-emerald-600 font-semibold">Step 2</div>
          </Card>

          {/* Step 3 */}
          <Card className="text-center hoverable">
            <div className="text-5xl mb-4">✓</div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">Issue Resolved</h3>
            <p className="text-gray-600">
              Admins verify resolutions and citizens receive notifications. Water is saved and infrastructure protected.
            </p>
            <div className="mt-4 text-emerald-600 font-semibold">Step 3</div>
          </Card>
        </div>
      </section>

      {/* User Roles Section */}
      <section className="bg-gray-50 py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">For Everyone</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              WaterLeak serves all stakeholders in water leak management
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Citizens */}
            <Card icon="👥" title="Citizens" className="hoverable">
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-start gap-2">
                  <span className="text-accent-600 mt-1">✓</span>
                  <span>Report water leaks easily</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-600 mt-1">✓</span>
                  <span>Track repair progress</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-600 mt-1">✓</span>
                  <span>Receive notifications</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-600 mt-1">✓</span>
                  <span>View community impact</span>
                </li>
              </ul>
            </Card>

            {/* Technicians */}
            <Card icon="🔧" title="Technicians" className="hoverable">
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-start gap-2">
                  <span className="text-accent-600 mt-1">✓</span>
                  <span>Claim repair requests</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-600 mt-1">✓</span>
                  <span>Update repair status</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-600 mt-1">✓</span>
                  <span>Manage workload</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-600 mt-1">✓</span>
                  <span>Coordinate with team</span>
                </li>
              </ul>
            </Card>

            {/* Admins */}
            <Card icon="⚙️" title="Administrators" className="hoverable">
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-start gap-2">
                  <span className="text-accent-600 mt-1">✓</span>
                  <span>Manage user accounts</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-600 mt-1">✓</span>
                  <span>Verify technicians</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-600 mt-1">✓</span>
                  <span>Monitor sensor data</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-600 mt-1">✓</span>
                  <span>View system analytics</span>
                </li>
              </ul>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-emerald-600 to-lime-500 text-black py-16 md:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">Ready to Make a Difference?</h2>
          <p className="text-xl text-black/80 mb-8">
            Join thousands of community members working together to reduce water waste and protect our infrastructure.
          </p>
          {!token && (
            <Link to="/register">
              <Button size="lg" variant="primary" className="bg-white text-emerald-800 hover:bg-emerald-50">
                Create Your Account Today →
              </Button>
            </Link>
          )}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 md:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Frequently Asked Questions</h2>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <Card title="How do I report a leak?" className="text-left">
            <p className="text-gray-600">
              Sign up, log in, and navigate to "Report Leak" in your dashboard. Provide the location, description, and optional photo. Submit and our team will review it immediately.
            </p>
          </Card>

          <Card title="How are repairs tracked?" className="text-left">
            <p className="text-gray-600">
              Once a technician claims your report, you'll receive real-time updates. Track progress from "My Reports" and get notified when the issue is resolved.
            </p>
          </Card>

          <Card title="Are Technicians verified?" className="text-left">
            <p className="text-gray-600">
              Yes, all technician accounts are verified by administrators before they can access the system. We ensure quality and reliability of service.
            </p>
          </Card>

          <Card title="Is my data secure?" className="text-left">
            <p className="text-gray-600">
              Absolutely. We use industry-standard encryption and security practices to protect your personal information and reports.
            </p>
          </Card>
        </div>
      </section>
    </div>
  );
}
