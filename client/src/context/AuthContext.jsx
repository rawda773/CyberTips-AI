import { createContext, useState, useEffect, useContext } from 'react';
import authService from '../services/auth';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [is2faRequired, setIs2faRequired] = useState(localStorage.getItem('is2faRequired') === 'true');
  const [tempEmail, setTempEmail] = useState(localStorage.getItem('tempEmail') || '');
  const [loading, setLoading] = useState(true);

  // Initialize and check token
  useEffect(() => {
    const initializeAuth = async () => {
      const storedUser = localStorage.getItem('user');
      const storedToken = localStorage.getItem('token');
      const stored2FA = localStorage.getItem('is2faRequired') === 'true';

      if (storedToken) {
        setToken(storedToken);
      }

      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser));
        } catch (err) {
          console.warn('Failed to parse stored user, clearing stale data', err);
          localStorage.removeItem('user');
        }
      } else if (storedToken) {
        // If we have a token but no user object, attempt to fetch profile
        try {
          const profile = await authService.getProfile();
          if (profile?.success && profile.user) {
            localStorage.setItem('user', JSON.stringify(profile.user));
            setUser(profile.user);
          }
        } catch (err) {
          console.warn('Failed to fetch profile with existing token, clearing token', err);
          localStorage.removeItem('token');
          setToken(null);
        }
      }

      if (stored2FA && !storedUser && storedToken) {
        setIs2faRequired(true);
      }

      setLoading(false);
    };
    initializeAuth();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await authService.login(email, password);
      if (data.success) {
        // Store temp token for OTP verification
        localStorage.setItem('token', data.token);
        localStorage.setItem('tempEmail', data.email);
        localStorage.setItem('is2faRequired', 'true');
        setToken(data.token);
        setTempEmail(data.email);
        setIs2faRequired(true);
        return { success: true, message: data.message };
      }
      return { success: false, message: data.message || 'Login failed' };
    } catch (error) {
      console.error('[CLIENT DEBUG] login error', error.response?.data || error.message || error);
      return { success: false, message: error.response?.data?.message || error.message || 'An error occurred during login' };
    } finally {
      setLoading(false);
    }
  };

  const adminLogin = async (email, password) => {
    setLoading(true);
    try {
      const data = await authService.adminLogin(email, password);
      if (data.success) {
        // Store temp token for OTP verification
        localStorage.setItem('token', data.token);
        localStorage.setItem('tempEmail', data.email);
        localStorage.setItem('is2faRequired', 'true');
        setToken(data.token);
        setTempEmail(data.email);
        setIs2faRequired(true);
        return { success: true, message: data.message };
      }
      return { success: false, message: data.message || 'Login failed' };
    } catch (error) {
      console.error('[CLIENT DEBUG] admin login error', error.response?.data || error.message || error);
      return { success: false, message: error.response?.data?.message || error.message || 'An error occurred during admin login' };
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password) => {
    setLoading(true);
    try {
      const data = await authService.register(name, email, password);
      if (data.success) {
        // Store temp token for OTP verification
        localStorage.setItem('token', data.token);
        localStorage.setItem('tempEmail', data.email);
        localStorage.setItem('is2faRequired', 'true');
        setToken(data.token);
        setTempEmail(data.email);
        setIs2faRequired(true);
        return { success: true, message: data.message };
      }
      return { success: false, message: data.message || 'Registration failed' };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || error.message || 'An error occurred during registration' };
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (otpCode) => {
    // Validate that we have a temporary token (user came from successful login)
    if (!token) {
      return { success: false, message: 'Session expired. Please log in again.' };
    }

    if (!is2faRequired) {
      return { success: false, message: 'Authentication already completed' };
    }

    setLoading(true);
    try {
      const data = await authService.verifyOtp(otpCode);
        if (data.success) {
        // Save final session details
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.removeItem('tempEmail');
        localStorage.removeItem('is2faRequired');
        
        setToken(data.token);
        setUser(data.user);
        setIs2faRequired(false);
        setTempEmail('');
        return { success: true, message: data.message, user: data.user, token: data.token };
      }
      return { success: false, message: data.message || 'Verification failed' };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || error.message || 'Verification failed' };
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    try {
      const data = await authService.resendOtp();
      return { success: true, message: data.message };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || error.message || 'Failed to resend code' };
    }
  };

  const logout = () => {
    // Clear all authentication data
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('tempEmail');
    localStorage.removeItem('is2faRequired');
    sessionStorage.clear();
    
    setToken(null);
    setUser(null);
    setIs2faRequired(false);
    setTempEmail('');
    
    console.log('[SECURITY] User logged out - all session data cleared');
  };

  const updateProfileInState = (updatedUser) => {
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    const newProfile = { ...currentUser, ...updatedUser };
    localStorage.setItem('user', JSON.stringify(newProfile));
    setUser(newProfile);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        is2faRequired,
        tempEmail,
        isAuthenticated: !!user && !!token && !is2faRequired,
        loading,
        login,
        adminLogin,
        register,
        verifyOtp,
        resendOtp,
        logout,
        updateProfile: updateProfileInState
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
