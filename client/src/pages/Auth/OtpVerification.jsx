import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiLock, FiArrowLeft, FiRefreshCw } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

const OtpVerification = () => {
  const { verifyOtp, resendOtp, tempEmail, token, is2faRequired, user, isAuthenticated } = useAuth();
  const { addNotification } = useNotification();
  const navigate = useNavigate();

  const [otp, setOtp] = useState(new Array(6).fill(''));
  const [timer, setTimer] = useState(300); // 5 minutes (300 seconds)
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (!token) {
      console.warn('[SECURITY] Attempted OTP access without valid login state');
      navigate('/login', { replace: true });
      return;
    }

    if (!is2faRequired) {
      if (isAuthenticated && user?.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else if (isAuthenticated) {
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/login', { replace: true });
      }
    }
  }, [token, is2faRequired, isAuthenticated, user, navigate]);

  // Countdown timer
  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (element, index) => {
    const val = element.value;
    if (isNaN(val)) return;

    const newOtp = [...otp];
    newOtp[index] = val.substring(val.length - 1); // Get last typed digit
    setOtp(newOtp);

    // Auto focus next input
    if (val && index < 5) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleKeyDown = (e, index) => {
    // Handle backspace back-focus
    if (e.key === 'Backspace') {
      const newOtp = [...otp];
      
      if (!otp[index] && index > 0) {
        newOtp[index - 1] = '';
        setOtp(newOtp);
        inputRefs.current[index - 1].focus();
      } else {
        newOtp[index] = '';
        setOtp(newOtp);
      }
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim();
    if (pastedData.length !== 6 || isNaN(pastedData)) return;

    const newOtp = pastedData.split('');
    setOtp(newOtp);
    inputRefs.current[5].focus();
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const otpCode = otp.join('');
    
    // Validate OTP is complete
    if (otpCode.length !== 6 || !/^\d{6}$/.test(otpCode)) {
      addNotification('Invalid Code', 'Please complete the 6-digit verification code.', 'warning');
      return;
    }

    setLoading(true);
    console.log('OTP ENTERED:', otpCode);
    try {
      const res = await verifyOtp(otpCode);
      if (res.success) {
        addNotification('Authentication Successful', 'Session established. Welcome back.', 'success');
        // Ensure token persisted and route based on the returned user role
        if (res.token) {
          localStorage.setItem('token', res.token);
        }
        const role = res.user?.role || 'user';
        if (role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          navigate('/dashboard');
        }
      } else {
        // Generic error message for security
        setOtp(new Array(6).fill(''));
        addNotification('Invalid Authentication Code', 'The verification code you entered is incorrect. Please try again.', 'danger');
      }
    } catch (err) {
      console.error('[OTP VERIFY ERROR]', err);
      setOtp(new Array(6).fill(''));
      addNotification('Invalid Authentication Code', 'The verification code you entered is incorrect. Please try again.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (timer > 240) {
      addNotification('Please Wait', 'A verification code was dispatched recently.', 'info');
      return;
    }

    setResending(true);
    try {
      const res = await resendOtp();
      if (res.success) {
        addNotification('OTP Regenerated', res.message, 'success');
        setOtp(new Array(6).fill(''));
        setTimer(300);
        inputRefs.current[0].focus();
      } else {
        addNotification('Resend Failed', res.message, 'danger');
      }
    } catch (err) {
      addNotification('API error', err.message, 'danger');
    } finally {
      setResending(false);
    }
  };

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}:${remainingSecs < 10 ? '0' : ''}${remainingSecs}`;
  };

  return (
    <div className="min-h-screen bg-cyber-bg flex items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-cyber-blue/5 blur-[150px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <button
          onClick={() => navigate('/login')}
          className="inline-flex items-center gap-2 text-xs text-cyber-muted hover:text-cyber-text transition-colors mb-6 uppercase tracking-wider font-semibold cursor-pointer"
        >
          <FiArrowLeft className="w-4 h-4" /> Cancel Sign In
        </button>

        {/* Brand */}
        <div className="flex flex-col items-center gap-2 mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-cyber-purple to-cyber-blue flex items-center justify-center shadow-lg shadow-cyber-purple/20">
            <FiLock className="w-6 h-6 text-white" />
          </div>
          <h2 className="font-bold text-2xl tracking-wider bg-gradient-to-r from-white via-cyber-blue to-cyber-purple bg-clip-text text-transparent mt-2">
            MFA CHALLENGE
          </h2>
          <p className="text-xs text-cyber-muted text-center max-w-[280px] leading-relaxed">
            Enter the 2FA authentication code sent to <span className="text-cyber-blue font-semibold">{tempEmail || 'your email'}</span>
          </p>
        </div>

        {/* Form panel */}
        <div className="glass-panel border-white/5 rounded-2xl p-8 shadow-2xl relative text-center">
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyber-blue/30 to-transparent" />
          
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            {/* Input Grid */}
            <div className="flex justify-between gap-2.5 my-2">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  type="text"
                  maxLength={1}
                  ref={(el) => (inputRefs.current[index] = el)}
                  value={digit}
                  onChange={(e) => handleChange(e.target, index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  onPaste={handlePaste}
                  className="w-12 h-14 bg-cyber-bg border border-white/10 text-cyber-text text-xl font-bold rounded-xl text-center focus:outline-none focus:border-cyber-purple focus:ring-1 focus:ring-cyber-purple font-mono transition-all"
                />
              ))}
            </div>

            {/* Timer Ticker */}
            <div className="text-xs text-cyber-muted flex items-center justify-center gap-2">
              <span>Code expires in:</span>
              <span className={`font-mono font-bold ${timer < 60 ? 'text-cyber-danger' : 'text-cyber-purple'}`}>
                {formatTime(timer)}
              </span>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || timer === 0}
              className="w-full py-3.5 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold text-sm tracking-wider uppercase transition-all shadow-lg shadow-cyber-purple/20 disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Decrypting Session...' : 'Confirm Authentication'}
            </button>
          </form>

          {/* Resend Code Option */}
          <div className="mt-6 flex flex-col gap-2 items-center">
            <button
              onClick={handleResend}
              disabled={resending || timer > 240}
              className="inline-flex items-center gap-1.5 text-xs text-cyber-blue font-bold hover:underline disabled:opacity-40 cursor-pointer"
            >
              <FiRefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              Request New Verification Signal
            </button>
            <p className="text-[10px] text-cyber-muted">
              Can't find the email? Check spam folders or verify your credential spelling.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OtpVerification;
