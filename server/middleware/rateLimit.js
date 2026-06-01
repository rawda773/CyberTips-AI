const rateLimit = require('express-rate-limit');

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // limit each IP to 200 requests per window
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 10, // limit each IP to 10 authentication requests
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 10 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const aiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 15, // limit each IP to 15 AI requests per minute
  message: {
    success: false,
    message: 'AI usage rate limit exceeded. Please wait a minute before requesting again.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const adminSearchLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // limit each IP to 30 admin search requests per minute
  message: {
    success: false,
    message: 'Admin search rate limit exceeded. Please wait a minute before searching again.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  generalLimiter,
  authLimiter,
  aiLimiter,
  adminSearchLimiter
};
