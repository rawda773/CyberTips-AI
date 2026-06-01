import { useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AdminSidebar from './AdminSidebar';
import TopNavbar from './TopNavbar';
import Spinner from '../Common/Spinner';

const AdminLayout = () => {
  const { isAuthenticated, is2faRequired, user, loading } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-cyber-bg gap-4">
        <Spinner size="lg" color="blue" />
        <span className="text-sm font-semibold tracking-wider text-cyber-blue uppercase animate-pulse">
          Authorizing administrative terminal credentials...
        </span>
      </div>
    );
  }

  // If not logged in at all, or 2FA pending
  if (!isAuthenticated && !is2faRequired) {
    return <Navigate to="/admin-login" replace />;
  }

  if (is2faRequired) {
    return <Navigate to="/verify-otp" replace />;
  }

  // Double check admin role permissions
  if (user?.role !== 'admin') {
    // If regular user somehow attempts to access admin space, send them to user dashboard
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen page-solid-bg text-cyber-text flex">
      {/* Admin Collapsible Sidebar */}
      <AdminSidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      
      {/* Admin Content Pane */}
      <div className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${collapsed ? 'pl-20' : 'pl-64'}`}>
        <TopNavbar searchPlaceholder="Search users, threat vectors, system logs, API calls..." />
        
        <main className="flex-1 p-6 overflow-x-hidden">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
