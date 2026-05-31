import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiMail, FiShield, FiArrowLeft, FiLock, FiCheck } from 'react-icons/fi';
import authService from '../../services/auth';
import { useNotification } from '../../context/NotificationContext';

const ForgotPassword = () => {
  const { addNotification } = useNotification();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState(1); // 1 = Request, 2 = Reset
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (!email) {
      addNotification('Field Required', 'Please enter your registered email address.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.forgotPassword(email);
      if (res.success) {
        addNotification('Reset Code Sent', res.message, 'success');
        setStep(2);
      } else {
        addNotification('Error', res.message, 'danger');
      }
    } catch (err) {
      addNotification('Failure', err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!otpCode || !newPassword) {
      addNotification('Fields Required', 'Please complete the OTP code and new password fields.', 'warning');
      return;
    }

    if (newPassword.length < 8) {
      addNotification('Weak Password', 'New password must be at least 8 characters.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.resetPassword(email, otpCode, newPassword);
      if (res.success) {
        addNotification('Password Updated', res.message, 'success');
        navigate('/login');
      } else {
        addNotification('Reset Failed', res.message, 'danger');
      }
    } catch (err) {
      addNotification('Error', err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cyber-bg flex items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Background Glow */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 w-[500px] h-[500px] rounded-full bg-cyber-purple/5 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-xs text-cyber-muted hover:text-cyber-text transition-colors mb-6 uppercase tracking-wider font-semibold"
        >
          <FiArrowLeft className="w-4 h-4" /> Back to Login
        </Link>

        {/* Brand Header */}
        <div className="flex flex-col items-center gap-2 mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-cyber-purple to-cyber-blue flex items-center justify-center shadow-lg shadow-cyber-purple/20">
            <FiShield className="w-6 h-6 text-white" />
          </div>
          <h2 className="font-bold text-2xl tracking-wider bg-gradient-to-r from-white via-cyber-blue to-cyber-purple bg-clip-text text-transparent mt-2">
            FORGOT PASSWORD
          </h2>
          <p className="text-sm text-cyber-muted">
            {step === 1 ? 'Request password reset code' : 'Set a new password for your account'}
          </p>
        </div>

        {/* Form Container */}
        <div className="glass-panel border-white/5 rounded-2xl p-8 shadow-2xl relative">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyber-blue/30 to-transparent" />

          {step === 1 ? (
            /* Step 1: Request OTP */
            <form onSubmit={handleRequestOtp} className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Registered Email</label>
                <div className="relative">
                  <FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyber-muted w-4.5 h-4.5" />
                  <input
                    type="email"
                    required
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple focus:ring-1 focus:ring-cyber-purple transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold text-sm tracking-wider uppercase transition-all shadow-lg shadow-cyber-purple/20 cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Sending reset code...' : 'Send Reset Code'}
              </button>
            </form>
          ) : (
            /* Step 2: Verification Code and Reset Password */
            <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
              {/* OTP */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Verification OTP Code</label>
                <div className="relative">
                  <FiCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyber-muted w-4.5 h-4.5" />
                  <input
                    type="text"
                    required
                    placeholder="Enter 6-digit code"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple focus:ring-1 focus:ring-cyber-purple transition-all font-mono tracking-widest text-center"
                  />
                </div>
                <p className="text-[10px] text-cyber-muted">Enter verification code dispatched to <span className="text-cyber-purple">{email}</span></p>
              </div>

              {/* New Password */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">New Password</label>
                <div className="relative">
                  <FiLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyber-muted w-4.5 h-4.5" />
                  <input
                    type="password"
                    required
                    placeholder="Minimum 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple focus:ring-1 focus:ring-cyber-purple transition-all font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-cyber-blue hover:bg-cyber-blue/80 text-cyber-bg font-bold text-sm tracking-wider uppercase transition-all shadow-lg shadow-cyber-blue/20 cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Resetting password...' : 'Reset Password'}
              </button>
              
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs text-cyber-muted hover:text-cyber-text mt-2 text-center"
              >
                Resend code to another address
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
