const express = require('express');
const path = require('path');
const { configureSecurityMiddleware } = require('./config/security');
const { securitySanitizer } = require('./middleware/security');
const { generalLimiter } = require('./middleware/rateLimit');

const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const uploadRoutes = require('./routes/upload.routes');
const chatbotRoutes = require('./routes/chatbot.routes');
const tipsRoutes = require('./routes/tips.routes');
const newsRoutes = require('./routes/news.routes');
const contactRoutes = require('./routes/contact.routes');
const adminRoutes = require('./routes/admin.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const notificationRoutes = require('./routes/notification.routes');

const app = express();

// Apply Security Headers & CORS
configureSecurityMiddleware(app);

// Request parsing
app.use(express.json({ limit: '10kb' })); // Payload size limit
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Input sanitization against NoSQL injection & XSS
app.use(securitySanitizer);

// Apply General Rate Limiter
app.use(generalLimiter);

// Log incoming auth requests for easier debugging
app.use((req, res, next) => {
  if (req.originalUrl.startsWith('/api/auth')) {
    console.log('[REQUEST] auth request:', req.method, req.originalUrl, 'from', req.ip);
    if (req.method === 'POST') {
      console.log('[REQUEST PAYLOAD]', req.body);
    }
  }
  next();
});

// Route Bindings
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/upload-avatar', uploadRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/tips', tipsRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/notifications', notificationRoutes);

// Root heartbeat check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    timestamp: new Date(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Fallback 404 Route
app.use((req, res, next) => {
  res.status(404).json({ success: false, message: 'API Endpoint not found' });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err.stack || err);
  const response = {
    success: false,
    message: err.message || 'Internal Server Error'
  };

  if (process.env.NODE_ENV === 'development') {
    response.error = err.stack || err;
  }

  res.status(err.status || 500).json(response);
});

module.exports = app;
