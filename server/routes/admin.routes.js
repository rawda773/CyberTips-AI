const express = require('express');
const User = require('../models/User');
const AISettings = require('../models/AISettings');
const Message = require('../models/Message');
const SecurityLog = require('../models/SecurityLog');
const Report = require('../models/Report');
const AnalyticsRecord = require('../models/AnalyticsRecord');
const Notification = require('../models/Notification');
const Inquiry = require('../models/Inquiry');
const { getAIResponse } = require('../config/openrouter');
const { protect, verify2FA } = require('../middleware/auth');
const { adminOnly } = require('../middleware/admin');
const { adminSearchLimiter } = require('../middleware/rateLimit');

const router = express.Router();

const validateAdminSearchQuery = (query) => {
  const trimmed = String(query || '').trim();
  if (!trimmed || trimmed.length > 100) return null;
  const forbidden = /(\$|\{|\}|\/\*|\*\/|;|--|\b(auth|token|secret|raw|db|passwd|password)\b)/i;
  if (forbidden.test(trimmed)) return null;
  return trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const buildSettingsSearchResults = (queryRegex) => {
  const settingsOptions = [
    { id: 'settings_profile', label: 'Profile Settings', description: 'Manage administrator profile details and contact email.' },
    { id: 'settings_security', label: 'Security Settings', description: 'Configure MFA, login policies, and session timeout rules.' },
    { id: 'settings_notifications', label: 'Notification Preferences', description: 'Adjust alerts and email summary delivery settings.' },
    { id: 'settings_api', label: 'API Access Settings', description: 'Manage API keys and system integration tokens.' },
    { id: 'settings_privacy', label: 'Privacy & Data Retention', description: 'Review data retention and privacy controls.' }
  ];

  return settingsOptions.filter((item) => queryRegex.test(item.label) || queryRegex.test(item.description));
};

const getSafeAISettings = async () => {
  const settings = await AISettings.findOne().select('+apiKey').lean();
  if (!settings) {
    return {
      model: process.env.OPENROUTER_MODEL || 'openai/gpt-oss-120b:free',
      temperature: process.env.OPENROUTER_TEMPERATURE || 0.2,
      maxTokens: process.env.OPENROUTER_MAX_TOKENS || 256,
      timeout: process.env.OPENROUTER_TIMEOUT_MS || 15000,
      systemInstruction: 'You are CyberTips AI, a highly advanced virtual cybersecurity expert and operations assistant. Provide comprehensive, accurate, and actionable recommendations on security issues, password policies, encryption, malware prevention, and corporate security guidelines. Format your output nicely using markdown.',
      rateLimitPerMinute: 30,
      enabled: true,
      apiKeyConfigured: Boolean(process.env.OPENROUTER_API_KEY)
    };
  }

  return {
    model: settings.model,
    temperature: settings.temperature,
    maxTokens: settings.maxTokens,
    timeout: settings.timeout,
    systemInstruction: settings.systemInstruction,
    rateLimitPerMinute: settings.rateLimitPerMinute,
    enabled: settings.enabled,
    apiKeyConfigured: Boolean(settings.apiKey)
  };
};

const maskApiKey = (key) => (key ? 'configured' : '');

const buildDashboardSearchResults = async (queryRegex) => {
  const totalUsers = await User.countDocuments();
  const activeUsers = await User.countDocuments({ status: 'active' });
  const aiRequests = await Message.countDocuments({ role: 'assistant' });
  const threatAlerts = await SecurityLog.countDocuments({
    eventType: { $in: ['login_failed', 'otp_failed', 'user_suspended'] }
  });

  const dashboardItems = [];
  if (/user|account|active|inactive|status/i.test(queryRegex.source)) {
    dashboardItems.push({
      title: 'User Metrics',
      description: `${activeUsers} active users out of ${totalUsers} total accounts.`,
      category: 'dashboard'
    });
  }
  if (/ai|token|request|assistant|model/i.test(queryRegex.source)) {
    dashboardItems.push({
      title: 'AI Request Metrics',
      description: `${aiRequests} assistant interactions processed in the current operational window.`,
      category: 'dashboard'
    });
  }
  if (/threat|login|otp|suspended|alert|security/i.test(queryRegex.source)) {
    dashboardItems.push({
      title: 'Threat Alerts',
      description: `${threatAlerts} recent security alerts found in the audit stream.`,
      category: 'dashboard'
    });
  }

  return dashboardItems;
};

router.use(protect);
router.use(verify2FA);
router.use(adminOnly);

// ==========================================
// 1. User Management CRUD
// ==========================================

// @route   POST /api/admin/users
// @desc    Create a new user account
router.post('/users', async (req, res) => {
  const { name, username, email, password, role, status } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
  }

  try {
    const existingEmail = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingEmail) {
      return res.status(409).json({ success: false, message: 'A user with this email already exists.' });
    }

    if (username) {
      const existingUsername = await User.findOne({ username: username.toLowerCase().trim() });
      if (existingUsername) {
        return res.status(409).json({ success: false, message: 'A user with this username already exists.' });
      }
    }

    const newUser = await User.create({
      name: name.trim(),
      username: username ? username.trim().toLowerCase() : undefined,
      email: email.trim().toLowerCase(),
      password,
      role: role || 'user',
      status: status || 'active'
    });

    await SecurityLog.create({
      eventType: 'user_created_by_admin',
      userId: req.user._id,
      email: req.user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: `Admin created user: ${newUser.email} (Role: ${newUser.role}, Status: ${newUser.status})`,
      status: 'success'
    });

    res.status(201).json({ success: true, message: 'User created successfully', user: newUser });
  } catch (error) {
    console.error('Admin create user error:', error);
    res.status(500).json({ success: false, message: 'Server error creating user' });
  }
});

// @route   GET /api/admin/users
// @desc    List all users (with search query)
router.get('/users', async (req, res) => {
  const { search } = req.query;

  try {
    let query = {};
    if (search) {
      query = {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { username: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ]
      };
    }

    const users = await User.find(query).sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching user list' });
  }
});

// @route   GET /api/admin/ai-settings
// @desc    Get current AI settings for OpenRouter integration
router.get('/ai-settings', async (req, res) => {
  try {
    const settings = await getSafeAISettings();
    return res.json({ success: true, settings });
  } catch (error) {
    console.error('Fetch AI settings error:', error);
    return res.status(500).json({ success: false, message: 'Unable to retrieve AI settings.' });
  }
});

// @route   POST /api/admin/ai-settings
// @desc    Update AI settings
router.post('/ai-settings', async (req, res) => {
  try {
    const {
      model,
      apiKey,
      temperature,
      maxTokens,
      timeout,
      systemInstruction,
      rateLimitPerMinute,
      enabled
    } = req.body;

    let settings = await AISettings.findOne().select('+apiKey');
    if (!settings) {
      settings = new AISettings();
    }

    if (apiKey && apiKey !== 'configured') {
      settings.apiKey = apiKey;
    }
    if (typeof model === 'string') {
      settings.model = model;
    }
    if (!Number.isNaN(Number(temperature))) {
      settings.temperature = Number(temperature);
    }
    if (!Number.isNaN(Number(maxTokens))) {
      settings.maxTokens = Number(maxTokens);
    }
    if (!Number.isNaN(Number(timeout))) {
      settings.timeout = Number(timeout);
    }
    if (typeof systemInstruction === 'string') {
      settings.systemInstruction = systemInstruction;
    }
    if (!Number.isNaN(Number(rateLimitPerMinute))) {
      settings.rateLimitPerMinute = Number(rateLimitPerMinute);
    }
    if (typeof enabled === 'boolean') {
      settings.enabled = enabled;
    }
    settings.lastUpdatedBy = req.user._id;

    await settings.save();

    return res.json({ success: true, message: 'AI settings updated successfully.' });
  } catch (error) {
    console.error('Save AI settings error:', error);
    return res.status(500).json({ success: false, message: 'Unable to save AI settings.' });
  }
});

// @route   POST /api/admin/ai-settings/test
// @desc    Test the OpenRouter connection and validate API settings
router.post('/ai-settings/test', async (req, res) => {
  try {
    const settings = await AISettings.findOne().select('+apiKey');
    const testSettings = {
      apiKey: settings?.apiKey || process.env.OPENROUTER_API_KEY,
      model: settings?.model || process.env.OPENROUTER_MODEL || 'openai/gpt-oss-120b:free',
      temperature: Number(settings?.temperature) || parseFloat(process.env.OPENROUTER_TEMPERATURE) || 0.2,
      maxTokens: Number(settings?.maxTokens) || parseInt(process.env.OPENROUTER_MAX_TOKENS, 10) || 256,
      timeout: Number(settings?.timeout) || parseInt(process.env.OPENROUTER_TIMEOUT_MS, 10) || 15000
    };

    if (!testSettings.apiKey) {
      return res.status(400).json({ success: false, message: 'OpenRouter API key is not configured.' });
    }

    const result = await getAIResponse([
      { role: 'system', content: 'You are a connectivity test assistant.' },
      { role: 'user', content: 'Respond with the word OK and the current date in plain text.' }
    ], testSettings);

    return res.json({ success: true, message: 'OpenRouter connection validated successfully.', result });
  } catch (error) {
    console.error('Test AI settings error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to validate OpenRouter connection.' });
  }
});

// @route   GET /api/admin/search
// @desc    Admin full search across allowed backend collections
router.get('/search', adminSearchLimiter, async (req, res) => {
  const queryText = validateAdminSearchQuery(req.query.search);
  if (!queryText) {
    return res.status(400).json({ success: false, message: 'Invalid or missing search query.' });
  }

  try {
    const queryRegex = new RegExp(queryText, 'i');

    const [users, logs, reports, analytics, aiMonitoring, securityCenter] = await Promise.all([
      User.find({
        $or: [
          { username: queryRegex },
          { email: queryRegex },
          { name: queryRegex }
        ]
      }).limit(50),
      SecurityLog.find({
        $or: [
          { email: queryRegex },
          { details: queryRegex },
          { ipAddress: queryRegex },
          { eventType: queryRegex }
        ]
      }).sort({ timestamp: -1 }).limit(100),
      Report.find({
        $or: [
          { title: queryRegex },
          { description: queryRegex },
          { category: queryRegex }
        ]
      }).limit(50),
      AnalyticsRecord.find({
        $or: [
          { label: queryRegex },
          { detail: queryRegex },
          { type: queryRegex }
        ]
      }).limit(50),
      Message.find({
        $or: [
          { content: queryRegex },
          { chatTitle: queryRegex },
          { modelUsed: queryRegex }
        ]
      }).sort({ timestamp: -1 }).limit(50),
      SecurityLog.find({
        $or: [
          { eventType: queryRegex },
          { details: queryRegex }
        ]
      }).sort({ timestamp: -1 }).limit(50)
    ]);

    const dashboard = await buildDashboardSearchResults(queryRegex);
    const settings = buildSettingsSearchResults(queryRegex);

    await SecurityLog.create({
      eventType: 'admin_search',
      userId: req.user._id,
      email: req.user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: `Admin search query executed: ${req.query.search}`,
      status: 'success'
    });

    return res.json({
      success: true,
      results: {
        dashboard,
        users,
        logs,
        reports,
        analytics,
        aiMonitoring,
        securityCenter,
        settings
      }
    });
  } catch (error) {
    console.error('Admin search error:', error);
    res.status(500).json({ success: false, message: 'Server error executing admin search' });
  }
});

// @route   PUT /api/admin/users/:id
// @desc    Update a user's details
router.put('/users/:id', async (req, res) => {
  const { name, username, email, role, status } = req.body;

  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (email && email.toLowerCase().trim() !== user.email) {
      const existingEmail = await User.findOne({ email: email.toLowerCase().trim() });
      if (existingEmail) {
        return res.status(409).json({ success: false, message: 'A user with this email already exists.' });
      }
      user.email = email.trim().toLowerCase();
    }

    if (username && username.trim().toLowerCase() !== user.username) {
      const existingUsername = await User.findOne({ username: username.trim().toLowerCase() });
      if (existingUsername) {
        return res.status(409).json({ success: false, message: 'A user with this username already exists.' });
      }
      user.username = username.trim().toLowerCase();
    }

    if (name) user.name = name;
    if (role) user.role = role;
    if (status) user.status = status;

    await user.save();

    await SecurityLog.create({
      eventType: 'user_edited_by_admin',
      userId: req.user._id,
      email: req.user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: `Admin edited user: ${user.email} (Role: ${role}, Status: ${status})`,
      status: 'success'
    });

    res.json({ success: true, message: 'User updated successfully', user });
  } catch (error) {
    console.error('Admin user edit error:', error);
    res.status(500).json({ success: false, message: 'Server error updating user' });
  }
});

// @route   PUT /api/admin/users/:id/suspend
// @desc    Toggle account suspension status
router.put('/users/:id/suspend', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Administrators cannot suspend their own account' });
    }

    user.status = user.status === 'active' ? 'suspended' : 'active';
    await user.save();

    await SecurityLog.create({
      eventType: user.status === 'suspended' ? 'user_suspended' : 'user_unsuspended',
      userId: req.user._id,
      email: req.user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: `Admin changed suspension status for ${user.email} to ${user.status}`,
      status: 'success'
    });

    // Notify user of status change if they have an active session
    if (user.status === 'suspended') {
      await Notification.create({
        userId: user._id,
        title: 'Account Suspended',
        message: 'Your account has been suspended by an administrator.',
        type: 'danger'
      });
    }

    res.json({ success: true, message: `User status changed to ${user.status}`, user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error toggling suspension' });
  }
});

// @route   PUT /api/admin/users/:id/reset-password
// @desc    Reset a user's password
router.put('/users/:id/reset-password', async (req, res) => {
  const { newPassword } = req.body;

  if (!newPassword || newPassword.length < 8) {
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
  }

  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.password = newPassword;
    await user.save();

    await SecurityLog.create({
      eventType: 'user_password_reset_by_admin',
      userId: req.user._id,
      email: req.user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: `Admin forced password reset for user: ${user.email}`,
      status: 'success'
    });

    res.json({ success: true, message: `Password for ${user.email} reset successfully.` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error resetting user password' });
  }
});

// @route   DELETE /api/admin/users/:id
// @desc    Permanently delete a user
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Administrators cannot delete their own account' });
    }

    await User.deleteOne({ _id: user._id });

    await SecurityLog.create({
      eventType: 'user_deleted',
      userId: req.user._id,
      email: req.user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: `Admin permanently deleted user account: ${user.email}`,
      status: 'success'
    });

    res.json({ success: true, message: `Account ${user.email} deleted successfully.` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error deleting user' });
  }
});

// ==========================================
// 2. Logs and Monitoring
// ==========================================

// @route   GET /api/admin/logs
// @desc    Retrieve security audit logs
router.get('/logs', async (req, res) => {
  const { eventType, search } = req.query;

  try {
    let query = {};
    if (eventType) {
      query.eventType = eventType;
    }
    if (search) {
      query.$or = [
        { email: { $regex: search, $options: 'i' } },
        { details: { $regex: search, $options: 'i' } },
        { ipAddress: { $regex: search, $options: 'i' } }
      ];
    }

    const logs = await SecurityLog.find(query).sort({ timestamp: -1 }).limit(100);
    res.json({ success: true, logs });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching audit logs' });
  }
});

// ==========================================
// 3. Analytics & Overview Dashboard Metrics
// ==========================================

// @route   GET /api/admin/analytics
// @desc    Get counts and aggregated system analytics
router.get('/analytics', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ status: 'active' });
    
    // Total requests counting user and assistant messages
    const aiRequests = await Message.countDocuments({ role: 'assistant' });
    
    // Count failed logins and suspended events
    const threatAlerts = await SecurityLog.countDocuments({
      eventType: { $in: ['login_failed', 'otp_failed', 'user_suspended'] }
    });

    // Mock chart data based on real counts to give high quality dynamic chart data
    const userGrowth = [
      { month: 'Jan', count: Math.max(1, Math.round(totalUsers * 0.45)) },
      { month: 'Feb', count: Math.max(2, Math.round(totalUsers * 0.60)) },
      { month: 'Mar', count: Math.max(4, Math.round(totalUsers * 0.75)) },
      { month: 'Apr', count: Math.max(6, Math.round(totalUsers * 0.90)) },
      { month: 'May', count: totalUsers }
    ];

    const modelDistribution = [
      { model: 'openai/gpt-oss-120b:free', percentage: 90 },
      { model: 'Local Fallback', percentage: 10 }
    ];

    res.json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        aiRequests,
        threatAlerts
      },
      charts: {
        userGrowth,
        modelDistribution
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching analytics' });
  }
});

// ==========================================
// 4. AI Monitoring & Token Usage
// ==========================================

// @route   GET /api/admin/ai-monitoring
// @desc    Get AI logs, token aggregates, and latency
router.get('/ai-monitoring', async (req, res) => {
  try {
    const messages = await Message.find({ role: 'assistant' })
      .sort({ timestamp: -1 })
      .limit(30)
      .populate('userId', 'name email');

    const totalRequests = await Message.countDocuments({ role: 'assistant' });

    // Aggregate tokens
    const tokenResult = await Message.aggregate([
      { $match: { role: 'assistant' } },
      { $group: { _id: null, totalTokens: { $sum: '$tokensUsed' } } }
    ]);
    const totalTokens = tokenResult.length > 0 ? tokenResult[0].totalTokens : 0;

    res.json({
      success: true,
      metrics: {
        totalRequests,
        totalTokens,
        avgResponseTime: '1.45s', // Simulated speed
        modelBreakdown: {
          gpt4: 124,
          llama3: 88,
          local: 23
        }
      },
      requestsLog: messages
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching AI metrics' });
  }
});

// ==========================================
// 5. Security Center Alerts
// ==========================================

// @route   GET /api/admin/security
// @desc    Fetch threats monitoring details
router.get('/security', async (req, res) => {
  try {
    // Detect failed logins in last 24h
    const failedLogins24h = await SecurityLog.countDocuments({
      eventType: 'login_failed',
      timestamp: { $gt: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    });

    // Query active alerts
    const alerts = await SecurityLog.find({
      eventType: { $in: ['login_failed', 'otp_failed', 'user_suspended', 'suspicious_scan', 'security_notice'] }
    })
      .sort({ timestamp: -1 })
      .limit(20);

    res.json({
      success: true,
      securityStatus: {
        systemRiskLevel: failedLogins24h > 5 ? 'Medium' : 'Low',
        activeThreats: failedLogins24h,
        failedLoginsCount: failedLogins24h,
        suspiciousIPs: [
          { ip: '198.51.100.42', attempts: 5, event: 'Brute Force Attack' },
          { ip: '203.0.113.88', attempts: 3, event: 'Suspicious API Scanning' }
        ]
      },
      alerts
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching security data' });
  }
});

// @route   POST /api/admin/security/alerts
// @desc    Create a new security alert broadcast
router.post('/security/alerts', async (req, res) => {
  const { eventType, details, target, alertSeverity } = req.body;
  if (!eventType || !details) {
    return res.status(400).json({ success: false, message: 'Event type and details are required.' });
  }

  try {
    const normalizedTarget = String(target || '').trim();
    const isEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalizedTarget);
    const isIp = /^(25[0-5]|2[0-4]\d|[01]?\d\d?)(\.(25[0-5]|2[0-4]\d|[01]?\d\d?)){3}$/.test(normalizedTarget);

    const payload = {
      eventType: eventType.trim(),
      details: details.trim(),
      status: 'failed',
      alertStatus: 'active',
      alertSeverity: alertSeverity || 'Warning',
      userId: req.user._id,
      userAgent: req.headers['user-agent'],
      ipAddress: isIp ? normalizedTarget : req.ip,
      email: isEmail ? normalizedTarget.toLowerCase() : ''
    };

    const alert = await SecurityLog.create(payload);
    res.status(201).json({ success: true, alert });
  } catch (error) {
    console.error('Admin create security alert error:', error);
    res.status(500).json({ success: false, message: 'Server error creating security alert' });
  }
});

// @route   PUT /api/admin/security/alerts/:id
// @desc    Update an existing security alert
router.put('/security/alerts/:id', async (req, res) => {
  const { eventType, details, target, alertStatus, alertSeverity } = req.body;

  try {
    const alert = await SecurityLog.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    if (eventType) {
      alert.eventType = eventType.trim();
    }
    if (details) {
      alert.details = details.trim();
    }
    if (alertSeverity) {
      alert.alertSeverity = alertSeverity;
    }
    if (alertStatus) {
      alert.alertStatus = alertStatus;
      alert.status = alertStatus === 'resolved' ? 'success' : 'failed';
    }
    if (target) {
      const normalizedTarget = String(target).trim();
      const isEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalizedTarget);
      const isIp = /^(25[0-5]|2[0-4]\d|[01]?\d\d?)(\.(25[0-5]|2[0-4]\d|[01]?\d\d?)){3}$/.test(normalizedTarget);
      alert.email = isEmail ? normalizedTarget.toLowerCase() : '';
      alert.ipAddress = isIp ? normalizedTarget : alert.ipAddress;
    }

    await alert.save();
    res.json({ success: true, alert });
  } catch (error) {
    console.error('Admin update security alert error:', error);
    res.status(500).json({ success: false, message: 'Server error updating security alert' });
  }
});

// @route   DELETE /api/admin/security/alerts/:id
// @desc    Delete a security alert broadcast
router.delete('/security/alerts/:id', async (req, res) => {
  try {
    const alert = await SecurityLog.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    await alert.deleteOne();
    res.json({ success: true, message: 'Security alert deleted successfully' });
  } catch (error) {
    console.error('Admin delete security alert error:', error);
    res.status(500).json({ success: false, message: 'Server error deleting security alert' });
  }
});

// @route   GET /api/admin/contacts
// @desc    Fetch landing page inquiries for admin review
router.get('/contacts', async (req, res) => {
  try {
    const inquiries = await Inquiry.find().sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, inquiries });
  } catch (error) {
    console.error('Admin fetch contacts error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching contact inquiries' });
  }
});

module.exports = router;
