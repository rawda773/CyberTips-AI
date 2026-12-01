const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const SecurityLog = require('../models/SecurityLog');
const { sendEmail } = require('../config/mail');
const { protect } = require('../middleware/auth');
const { registerValidation, loginValidation } = require('../middleware/validation');
const { authLimiter } = require('../middleware/rateLimit');

const router = express.Router();

const normalizeEmail = (email) => {
  return (email || '').toString().trim().toLowerCase();
};

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const isDevelopment = process.env.NODE_ENV === 'development';

const signTempToken = (userId) => {
  return jwt.sign(
    { id: userId, is2faVerified: false },
    process.env.JWT_SECRET || 'cybertips_jwt_secret_key_88442211',
    { expiresIn: '15m' }
  );
};

const signSessionToken = (userId, role) => {
  return jwt.sign(
    { id: userId, is2faVerified: true, role },
    process.env.JWT_SECRET || 'cybertips_jwt_secret_key_88442211',
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

// @route   POST /api/auth/register
// @desc    Register a new user, initiates 2FA
router.post('/register', authLimiter, registerValidation, async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = normalizeEmail(email);

  try {
    let user = await User.findOne({ email: normalizedEmail });
    if (user) {
      await SecurityLog.create({
        eventType: 'registration_failed',
        email: normalizedEmail,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        details: 'Email already registered',
        status: 'failed'
      });
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    // Ensure we provide a `username` to satisfy any existing unique index on username
    let username = (email.split('@')[0] || name || 'user').toString().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    // If username already exists, append a short time-based suffix
    const usernameExists = await User.findOne({ username });
    if (usernameExists) {
      username = `${username}${Date.now().toString().slice(-4)}`;
    }

    user = new User({
      name,
      email: normalizedEmail,
      password,
      username
    });

    const otp = generateOTP();
    user.otpCode = otp;
    user.otpExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiration
    user.otpAttempts = 0;

    await user.save();

    await sendEmail({
      to: user.email,
      subject: 'CyberTips AI - Verify Your Account',
      text: `Your account verification code is: ${otp}. It will expire in 5 minutes.`,
      html: `<h3>Account Verification</h3><p>Thank you for registering at CyberTips AI.</p><p>Your verification code is: <strong>${otp}</strong></p><p>This code will expire in 5 minutes.</p>`
    });

    await SecurityLog.create({
      eventType: 'registration_initiated',
      userId: user._id,
      email: user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: '2FA OTP sent for registration validation',
      status: 'success'
    });

    const tempToken = signTempToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Registration successful. Verification code sent to email.',
      token: tempToken,
      email: user.email
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ success: false, message: 'Server error during registration' });
  }
});

// @route   POST /api/auth/login
// @desc    Log in user, initiates 2FA OTP
router.post('/login', authLimiter, loginValidation, async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = normalizeEmail(email);

  try {
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    
    if (!user) {
      await SecurityLog.create({
        eventType: 'login_failed',
        email: normalizedEmail,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        details: 'User not found',
        status: 'failed'
      });
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (user.status === 'suspended') {
      await SecurityLog.create({
        eventType: 'login_failed',
        userId: user._id,
        email: user.email,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        details: 'Account suspended access attempt',
        status: 'failed'
      });
      return res.status(403).json({ success: false, message: 'Your account is suspended. Please contact administrator.' });
    }

    const isMatch = await user.comparePassword(password);
    
    if (!isMatch) {
      await SecurityLog.create({
        eventType: 'login_failed',
        userId: user._id,
        email: user.email,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        details: 'Incorrect password',
        status: 'failed'
      });
      
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const otp = generateOTP();

    await User.updateOne({ _id: user._id }, {
      $set: {
        otpCode: otp,
        otpExpires: new Date(Date.now() + 5 * 60 * 1000), // 5 mins
        otpAttempts: 0
      }
    });

    await sendEmail({
      to: user.email,
      subject: 'CyberTips AI - One-Time Verification Code',
      text: `Your login verification code is: ${otp}. It will expire in 5 minutes.`,
      html: `<h3>Login Authentication</h3><p>A login request was made for your CyberTips AI account.</p><p>Your verification code is: <strong>${otp}</strong></p><p>This code will expire in 5 minutes.</p>`
    });

    await SecurityLog.create({
      eventType: 'login_initiated',
      userId: user._id,
      email: user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: '2FA OTP sent for login validation',
      status: 'success'
    });

    const tempToken = signTempToken(user._id);

    res.json({
      success: true,
      message: 'Credentials valid. Verification code sent.',
      token: tempToken,
      email: user.email
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error during login' });
  }
});

// @route   POST /api/auth/admin-login
// @desc    Log in admin user, initiates 2FA OTP
router.post('/admin-login', authLimiter, loginValidation, async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = normalizeEmail(email);

  try {
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    
    if (!user || user.role !== 'admin') {
      await SecurityLog.create({
        eventType: 'login_failed',
        email: normalizedEmail,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        details: 'Admin login unauthorized',
        status: 'failed'
      });
      return res.status(401).json({ success: false, message: 'Invalid admin credentials' });
    }

    if (user.status === 'suspended') {
      await SecurityLog.create({
        eventType: 'login_failed',
        userId: user._id,
        email: user.email,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        details: 'Admin account suspended access attempt',
        status: 'failed'
      });
      return res.status(403).json({ success: false, message: 'Your account is suspended. Please contact administrator.' });
    }

    const isMatch = await user.comparePassword(password);
    
    if (!isMatch) {
      await SecurityLog.create({
        eventType: 'login_failed',
        userId: user._id,
        email: user.email,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        details: 'Incorrect admin password',
        status: 'failed'
      });
      
      return res.status(401).json({ success: false, message: 'Invalid admin credentials' });
    }

    const otp = generateOTP();

    await User.updateOne({ _id: user._id }, {
      $set: {
        otpCode: otp,
        otpExpires: new Date(Date.now() + 5 * 60 * 1000), // 5 mins
        otpAttempts: 0
      }
    });

    await sendEmail({
      to: user.email,
      subject: 'CyberTips AI - Admin Verification Code',
      text: `Your admin login verification code is: ${otp}. It will expire in 5 minutes.`,
      html: `<h3>Admin Login Authentication</h3><p>A login request was made for your CyberTips AI admin account.</p><p>Your verification code is: <strong>${otp}</strong></p><p>This code will expire in 5 minutes.</p>`
    });

    await SecurityLog.create({
      eventType: 'login_initiated',
      userId: user._id,
      email: user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: '2FA OTP sent for admin login validation',
      status: 'success'
    });

    const tempToken = signTempToken(user._id);

    res.json({
      success: true,
      message: 'Admin credentials valid. Verification code sent.',
      token: tempToken,
      email: user.email
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ success: false, message: 'Server error during admin login' });
  }
});

// @route   POST /api/auth/verify-otp
// @desc    Verify 2FA OTP code and returns session JWT
router.post('/verify-otp', protect, async (req, res) => {
  const { otpCode } = req.body;
  const user = req.user;

  console.log('Request body:', req.body);
  console.log('OTP RECEIVED:', otpCode);
  console.log('Authenticated user in verify-otp:', user?.email);
  console.log('User ID in verify-otp:', user?._id);

  if (req.is2faVerified) {
    return res.status(400).json({ success: false, message: 'Already 2FA verified' });
  }

  if (!otpCode) {
    return res.status(400).json({ success: false, message: 'Please provide verification code' });
  }

  try {
    if (!user.otpCode || !user.otpExpires) {
      console.log('DATABASE OTP MISSING OR EXPIRED:', user.otpCode, user.otpExpires);
      return res.status(400).json({ success: false, message: 'No active OTP verification code found' });
    }

    console.log('DATABASE OTP:', user.otpCode);
    console.log('RECEIVED OTP:', otpCode);

    const submittedOtp = String(otpCode).trim();
    const storedOtp = String(user.otpCode).trim();
    console.log('STORED:', storedOtp);
    console.log('SUBMITTED:', submittedOtp);

    // Check expiration
    if (new Date() > user.otpExpires) {
      await SecurityLog.create({
        eventType: 'otp_failed',
        userId: user._id,
        email: user.email,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        details: 'Expired OTP submitted',
        status: 'failed'
      });
      return res.status(400).json({ success: false, message: 'Verification code has expired. Please request a new one.' });
    }

    // Limit attempts
    if (user.otpAttempts >= 5) {
      // Suspend without triggering full-model validation
      await User.updateOne({ _id: user._id }, { $set: { status: 'suspended', otpCode: null, otpExpires: null } });
      await SecurityLog.create({
        eventType: 'user_suspended',
        userId: user._id,
        email: user.email,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        details: 'Account suspended due to too many failed 2FA OTP attempts',
        status: 'failed'
      });
      return res.status(403).json({ success: false, message: 'Too many failed attempts. Account suspended. Contact administrator.' });
    }

    if (storedOtp !== submittedOtp) {
      // Increment attempts without full-document validation
      await User.updateOne({ _id: user._id }, { $inc: { otpAttempts: 1 } });
      console.log('OTP mismatch: stored vs submitted', storedOtp, submittedOtp);
      await SecurityLog.create({
        eventType: 'otp_failed',
        userId: user._id,
        email: user.email,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        details: `Incorrect OTP code. Attempt ${user.otpAttempts}`,
        status: 'failed'
      });
      return res.status(400).json({ success: false, message: 'Invalid verification code' });
    }

    // Success! Clear OTP fields and set lastLogin without triggering full validation
    await User.updateOne({ _id: user._id }, {
      $set: { otpCode: null, otpExpires: null, otpAttempts: 0, lastLogin: new Date() }
    });

    await SecurityLog.create({
      eventType: 'login_success',
      userId: user._id,
      email: user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: 'Successful login with 2FA verification',
      status: 'success'
    });

    const sessionToken = signSessionToken(user._id, user.role);

    res.json({
      success: true,
      message: 'Verification successful',
      token: sessionToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar || null
      }
    });
  } catch (error) {
    console.error('OTP Verification error:', error);
    res.status(500).json({ success: false, message: 'Server error during OTP verification' });
  }
});

// @route   POST /api/auth/resend-otp
// @desc    Resend 2FA OTP code
router.post('/resend-otp', protect, async (req, res) => {
  const user = req.user;

  if (req.is2faVerified) {
    return res.status(400).json({ success: false, message: 'Already 2FA verified' });
  }

  try {
    const otp = generateOTP();
    await User.updateOne({ _id: user._id }, {
      $set: { otpCode: otp, otpExpires: new Date(Date.now() + 5 * 60 * 1000), otpAttempts: 0 }
    });

    await sendEmail({
      to: user.email,
      subject: 'CyberTips AI - Resent Verification Code',
      text: `Your new login verification code is: ${otp}. It will expire in 5 minutes.`,
      html: `<h3>Authentication Verification</h3><p>Your requested verification code is: <strong>${otp}</strong></p><p>This code will expire in 5 minutes.</p>`
    });

    await SecurityLog.create({
      eventType: 'otp_resent',
      userId: user._id,
      email: user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: 'New 2FA OTP code resent',
      status: 'success'
    });

    res.json({ success: true, message: 'New verification code sent.' });
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({ success: false, message: 'Server error resending OTP' });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Initiate password reset, sends OTP / link
router.post('/forgot-password', authLimiter, async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, message: 'Please provide email address' });
  }

  try {
    const normalizedEmail = normalizeEmail(email);
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      // Return success anyway to prevent username enumeration (security best practice)
      return res.json({ success: true, message: 'If email is registered, verification code is sent.' });
    }

    const resetOtp = generateOTP();
    await User.updateOne({ _id: user._id }, {
      $set: { otpCode: resetOtp, otpExpires: new Date(Date.now() + 15 * 60 * 1000), otpAttempts: 0 }
    });

    await sendEmail({
      to: user.email,
      subject: 'CyberTips AI - Reset Password Request',
      text: `Your password reset code is: ${resetOtp}. It will expire in 15 minutes.`,
      html: `<h3>Password Reset Request</h3><p>We received a request to reset your password.</p><p>Use verification code: <strong>${resetOtp}</strong></p><p>This code is valid for 15 minutes.</p>`
    });

    await SecurityLog.create({
      eventType: 'forgot_password_requested',
      userId: user._id,
      email: user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: 'Password reset OTP dispatched',
      status: 'success'
    });

    res.json({ success: true, message: 'Verification code sent to email.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ success: false, message: 'Server error processing request' });
  }
});

// @route   POST /api/auth/reset-password
// @desc    Reset password using OTP code
router.post('/reset-password', authLimiter, async (req, res) => {
  const { email, otpCode, newPassword } = req.body;
  const normalizedEmail = normalizeEmail(email);

  if (!email || !otpCode || !newPassword) {
    return res.status(400).json({ success: false, message: 'Please provide all details' });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
  }

  try {
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid reset attempt' });
    }

    if (!user.otpCode || !user.otpExpires || user.otpCode !== otpCode) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code' });
    }

    if (new Date() > user.otpExpires) {
      return res.status(400).json({ success: false, message: 'Verification code has expired' });
    }

    user.password = newPassword;
    user.otpCode = null;
    user.otpExpires = null;
    user.otpAttempts = 0;
    await user.save();

    await SecurityLog.create({
      eventType: 'password_reset_success',
      userId: user._id,
      email: user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: 'Password reset completed successfully via OTP verification',
      status: 'success'
    });

    res.json({ success: true, message: 'Password reset successful. You may now log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, message: 'Server error resetting password' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current authenticated user info
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        username: user.username,
        avatar: user.avatar || null
      }
    });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching user' });
  }
});

module.exports = router;
