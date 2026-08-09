// src/components/DashboardLayout.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function DashboardLayout({ title, children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const token = localStorage.getItem("access_token");
  const userRole = localStorage.getItem("user_role");

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_role");
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Professional Header */}
      <header className="bg-white shadow-soft sticky top-0 z-50 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link to="/" className="flex-shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-emerald-600 to-teal-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">💧</span>
                </div>
                <span className="text-xl font-bold text-gray-900">WaterLeak</span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-8">
              <Link to="/" className="text-gray-700 hover:text-emerald-600 transition font-medium text-sm">Home</Link>
              <Link to="/contact" className="text-gray-700 hover:text-emerald-600 transition font-medium text-sm">Contact</Link>
              
              {!token ? (
                <div className="flex gap-3">
                  <Link to="/login" className="px-4 py-2 text-emerald-600 hover:text-emerald-700 font-medium text-sm">
                    Sign In
                  </Link>
                  <Link to="/register" className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-medium text-sm">
                    Sign Up
                  </Link>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <span className="px-3 py-1 bg-accent-100 text-accent-700 rounded-full text-xs font-semibold">
                    {userRole?.toUpperCase()}
                  </span>
                  <Link to={`/${userRole || "citizen"}`} className="text-gray-700 hover:text-emerald-600 transition font-medium text-sm">
                    Dashboard
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition font-medium text-sm"
                  >
                    Logout
                  </button>
                </div>
              )}
            </nav>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:text-emerald-600 focus:outline-none"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <nav className="md:hidden pb-4 border-t border-gray-200">
              <Link to="/" className="block px-0 py-2 text-gray-700 hover:text-emerald-600 transition font-medium">Home</Link>
              <Link to="/contact" className="block px-0 py-2 text-gray-700 hover:text-emerald-600 transition font-medium">Contact</Link>
              
              {!token ? (
                <div className="flex flex-col gap-2 mt-4 pt-4 border-t border-gray-200">
                  <Link to="/login" className="block px-4 py-2 text-emerald-600 font-medium">Sign In</Link>
                  <Link to="/register" className="block px-4 py-2 bg-emerald-600 text-white rounded-lg text-center font-medium">Sign Up</Link>
                </div>
              ) : (
                <div className="flex flex-col gap-2 mt-4 pt-4 border-t border-gray-200">
                  <Link to={`/${userRole || "citizen"}`} className="block px-4 py-2 text-emerald-600 font-medium">Dashboard</Link>
                  <button onClick={handleLogout} className="block w-full text-left px-4 py-2 text-red-600 font-medium">Logout</button>
                </div>
              )}
            </nav>
          )}
        </div>
      </header>

      {/* Main content area */}
      <main className="flex-1 w-full">
        {children}
      </main>

      {/* Professional Footer */}
      <footer className="bg-gray-900 text-gray-300 border-t border-gray-800 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Brand */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-emerald-600 to-teal-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold">💧</span>
                </div>
                <span className="text-lg font-bold text-white">WaterLeak</span>
              </div>
              <p className="text-sm text-gray-400">Report and manage water leaks in your community.</p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-white font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/" className="hover:text-emerald-400 transition">Home</Link></li>
                <li><Link to="/contact" className="hover:text-emerald-400 transition">Contact</Link></li>
                {!token && (
                  <>
                    <li><Link to="/login" className="hover:text-emerald-400 transition">Sign In</Link></li>
                    <li><Link to="/register" className="hover:text-emerald-400 transition">Sign Up</Link></li>
                  </>
                )}
              </ul>
            </div>

            {/* Features */}
            <div>
              <h4 className="text-white font-semibold mb-4">Features</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-emerald-400 transition">Report Leaks</a></li>
                <li><a href="#" className="hover:text-emerald-400 transition">Track Status</a></li>
                <li><a href="#" className="hover:text-emerald-400 transition">Community Map</a></li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h4 className="text-white font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-emerald-400 transition">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-emerald-400 transition">Terms of Service</a></li>
                <li><a href="#" className="hover:text-emerald-400 transition">About Us</a></li>
              </ul>
            </div>
          </div>

          {/* Copyright */}
          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-gray-400">© 2026 WaterLeak. All rights reserved.</p>
            <div className="flex gap-4 mt-4 md:mt-0">
              <a href="#" className="text-gray-400 hover:text-emerald-400 transition">Facebook</a>
              <a href="#" className="text-gray-400 hover:text-emerald-400 transition">Twitter</a>
              <a href="#" className="text-gray-400 hover:text-emerald-400 transition">LinkedIn</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
