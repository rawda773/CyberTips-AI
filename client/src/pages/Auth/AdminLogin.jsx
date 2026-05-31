import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiMail, FiLock, FiEye, FiEyeOff, FiSliders, FiArrowLeft, FiAlertTriangle } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';

const AdminLogin = () => {
  const { login, isAuthenticated, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      if (user?.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/dashboard');
      }
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    // Only validate that fields are not empty
    if (!email.trim() || !password.trim()) {
      setAuthError('Please enter your email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await login(email, password);
      if (res.success) {
        // Clear form and redirect to MFA
        setEmail('');
        setPassword('');
        navigate('/verify-otp');
      } else {
        setAuthError(res.message || 'Invalid email or password.');
      }
    } catch (err) {
      setAuthError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cyber-bg flex items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Background Glow effects */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 w-[500px] h-[500px] rounded-full bg-cyber-purple/10 blur-[150px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 w-[500px] h-[500px] rounded-full bg-cyber-danger/5 blur-[150px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        
        {/* Go Back button */}
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-xs text-cyber-muted hover:text-cyber-text transition-colors mb-6 uppercase tracking-wider font-semibold"
        >
          <FiArrowLeft className="w-4 h-4" /> User Portal
        </Link>

        {/* Logo/Brand */}
        <div className="flex flex-col items-center gap-2 mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-cyber-danger to-cyber-purple flex items-center justify-center shadow-lg shadow-cyber-purple/20 border border-cyber-purple/30">
            <FiSliders className="w-6 h-6 text-white" />
          </div>
          <h2 className="font-bold text-2xl tracking-wider text-white mt-2 flex items-center gap-2">
            CyberTips AI
          </h2>
          <p className="text-xs font-semibold text-cyber-purple uppercase tracking-widest flex items-center gap-1.5">
            <FiAlertTriangle className="w-3.5 h-3.5" /> Admin Portal
          </p>
        </div>

        {/* Card Form */}
        <div className="glass-panel border-cyber-purple/20 rounded-2xl p-8 shadow-2xl relative shadow-cyber-purple/5">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyber-purple/40 to-transparent" />
          
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {/* Email Field */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Admin Serial Email</label>
              <div className="relative">
                <FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyber-muted w-4.5 h-4.5" />
                <input
                  type="email"
                  placeholder="admin@cybertips.ai"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple focus:ring-1 focus:ring-cyber-purple transition-all"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Admin Console Key</label>
              <div className="relative">
                <FiLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyber-muted w-4.5 h-4.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  className={`w-full pl-11 pr-11 py-3 rounded-xl bg-cyber-bg border text-cyber-text text-sm focus:outline-none transition-all font-mono ${authError ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500' : 'border-white/10 focus:border-cyber-purple focus:ring-1 focus:ring-cyber-purple'}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-cyber-muted hover:text-cyber-text transition-colors"
                >
                  {showPassword ? <FiEyeOff className="w-4.5 h-4.5" /> : <FiEye className="w-4.5 h-4.5" />}
                </button>
              </div>
              {authError && (
                <p className="text-xs text-red-400 mt-2">{authError}</p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 mt-2 rounded-xl bg-gradient-to-r from-cyber-purple to-cyber-danger hover:opacity-90 text-white font-bold text-sm tracking-wider uppercase transition-all shadow-lg shadow-cyber-purple/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span>Validating serial key...</span>
              ) : (
                <span>Request Admin authorization</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
