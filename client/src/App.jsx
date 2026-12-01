import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './components/ProtectedRoute';

// Layouts
import UserLayout from './components/Layout/UserLayout';
import AdminLayout from './components/Layout/AdminLayout';

// Public Pages
import LandingPage from './pages/Landing/LandingPage';
import Login from './pages/Auth/Login';
import AdminLogin from './pages/Auth/AdminLogin';
import Register from './pages/Auth/Register';
import ForgotPassword from './pages/Auth/ForgotPassword';
import OtpVerification from './pages/Auth/OtpVerification';

// User Dashboard Pages
import UserDashboard from './pages/User/UserDashboard';
import Chatbot from './pages/User/Chatbot';
import Tips from './pages/User/Tips';
import News from './pages/User/News';
import Bookmarks from './pages/User/Bookmarks';
import Settings from './pages/User/Settings';

// Admin Dashboard Pages
import AdminDashboard from './pages/Admin/AdminDashboard';
import AdminUsers from './pages/Admin/AdminUsers';
import AdminLogs from './pages/Admin/AdminLogs';
import AdminReports from './pages/Admin/AdminReports';
import AdminAnalytics from './pages/Admin/AdminAnalytics';
import AdminAIMonitoring from './pages/Admin/AdminAIMonitoring';
import AdminSecurityCenter from './pages/Admin/AdminSecurityCenter';
import AdminSettings from './pages/Admin/AdminSettings';

function App() {
  useEffect(() => {
    // Reveal on scroll: add 'in-view' to elements with class 'reveal'
    const els = Array.from(document.querySelectorAll('.reveal'));
    if (!els.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add('in-view');
      });
    }, { threshold: 0.2 });
    els.forEach(e => io.observe(e));
    return () => io.disconnect();
  }, []);

  return (
    <BrowserRouter>
      <NotificationProvider>
        <AuthProvider>
          {/* Global background overlays for premium cyber theme */}
          <div className="bg-layer cyber-grid" aria-hidden="true" />
          <div className="bg-layer network-lines" aria-hidden="true">
            {/* Optional SVG network lines can be injected here if desired */}
          </div>
          <div className="bg-layer orb orb-blue slow-float" style={{left: '6%', top: '12%'}} aria-hidden="true" />
          <div className="bg-layer orb orb-purple slow-float" style={{right: '8%', bottom: '8%'}} aria-hidden="true" />
          <Routes>
            {/* 1. Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/admin-login" element={<AdminLogin />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/verify-otp" element={<OtpVerification />} />

            {/* 2. User Console Sub-Routes (Protected) */}
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute requiredRole="user">
                  <UserLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<UserDashboard />} />
              <Route path="chat" element={<Chatbot />} />
              <Route path="tips" element={<Navigate to="/dashboard/tips/all" replace />} />
              <Route path="tips/:category" element={<Tips />} />
              <Route path="news" element={<News />} />
              <Route path="bookmarks" element={<Bookmarks />} />
              <Route path="settings" element={<Settings />} />
            </Route>

            {/* 3. Admin Console Sub-Routes (Protected) */}
            <Route 
              path="/admin" 
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="logs" element={<AdminLogs />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="ai-monitoring" element={<AdminAIMonitoring />} />
              <Route path="security" element={<AdminSecurityCenter />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="profile" element={<Navigate to="/admin/settings?view=profile" replace />} />
            </Route>

            {/* 4. Fallback Routing */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </NotificationProvider>
    </BrowserRouter>
  );
}

export default App;
