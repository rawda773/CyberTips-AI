import { useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import UserSidebar from './UserSidebar';
import TopNavbar from './TopNavbar';
import Spinner from '../Common/Spinner';

const UserLayout = () => {
  const { isAuthenticated, is2faRequired, loading } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-cyber-bg gap-4">
        <Spinner size="lg" color="purple" />
        <span className="text-sm font-semibold tracking-wider text-cyber-purple uppercase animate-pulse">
          Decrypting session credentials...
        </span>
      </div>
    );
  }

  // If not logged in, redirect to login
  if (!isAuthenticated && !is2faRequired) {
    return <Navigate to="/login" replace />;
  }

  // If 2FA OTP verification is pending, redirect to OTP verification screen
  if (is2faRequired) {
    return <Navigate to="/verify-otp" replace />;
  }

  return (
    <div className="min-h-screen page-solid-bg text-cyber-text flex">
      {/* Collapsible Sidebar */}
      <UserSidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      
      {/* Dashboard Content Container */}
      <div className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${collapsed ? 'pl-20' : 'pl-[280px]'}`}>
        <TopNavbar searchPlaceholder="Search tips, news, and history..." />
        
        <main className="flex-1 p-6 overflow-x-hidden">
          <div className="min-w-0 w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default UserLayout;
