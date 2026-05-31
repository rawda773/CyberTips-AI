import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Spinner from './Common/Spinner';

/**
 * ProtectedRoute Component
 * 
 * Enforces authentication requirements before allowing access to protected pages:
 * - User must be logged in (have valid token)
 * - User must have completed 2FA verification (is2faRequired === false)
 * - User must have a valid user object
 * 
 * If authentication is incomplete, redirects to login page.
 * If 2FA is pending, redirects to OTP verification page.
 */
const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { user, token, is2faRequired, isAuthenticated, loading } = useAuth();

  // Still checking authentication status
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  // No token at all - redirect to login
  if (!token) {
    console.warn('[SECURITY] Unauthorized access attempt: No token found');
    return <Navigate to="/login" replace />;
  }

  // 2FA verification is still pending - redirect to OTP page
  if (is2faRequired) {
    console.warn('[SECURITY] Unauthorized access attempt: 2FA verification pending');
    return <Navigate to="/verify-otp" replace />;
  }

  // No user object - invalid session
  if (!user) {
    console.warn('[SECURITY] Unauthorized access attempt: No user object');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('tempEmail');
    return <Navigate to="/login" replace />;
  }

  // User is not fully authenticated
  if (!isAuthenticated) {
    console.warn('[SECURITY] Unauthorized access attempt: Authentication incomplete');
    return <Navigate to="/login" replace />;
  }

  // Check role-based access if specified
  if (requiredRole && user.role !== requiredRole) {
    console.warn(`[SECURITY] Unauthorized access attempt: User role '${user.role}' does not match required role '${requiredRole}'`);
    return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'} replace />;
  }

  // All checks passed - render the component
  return children;
};

export default ProtectedRoute;
