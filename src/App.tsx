import React, { useState, useEffect } from "react";
import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Portfolio from "./components/Portfolio";
import AdminPanel from "./components/AdminPanel";
import AdminLogin from "./components/AdminLogin";
import ThemeProvider from "./components/ThemeProvider";
import "./styles/themes.css";

export default function App() {
  return (
    <ThemeProvider>
      <Router>
        <div className="min-h-screen">
          <Routes>
            <Route path="/" element={<Portfolio />} />
            <Route path="/gadmin" element={<AdminRoute />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Toaster />
        </div>
      </Router>
    </ThemeProvider>
  );
}

function AdminRoute() {
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const adminStatus = useQuery(api.admin.checkAdminSession);

  // Admin sessiyasini tekshirish
  useEffect(() => {
    if (adminStatus?.isAdmin) {
      setShowAdminPanel(true);
    } else {
      setShowAdminPanel(false);
    }
  }, [adminStatus]);

  if (adminStatus === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Authenticated>
        {showAdminPanel ? (
          <AdminPanel />
        ) : (
          <AdminLogin onLoginSuccess={() => setShowAdminPanel(true)} />
        )}
      </Authenticated>
      <Unauthenticated>
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="max-w-md w-full mx-auto p-6">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Admin Panel
              </h1>
              <p className="text-gray-600">
                Admin panelga kirish uchun tizimga kiring
              </p>
            </div>
            <SignInForm />
          </div>
        </div>
      </Unauthenticated>
    </div>
  );
}
