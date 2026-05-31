const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized to access this resource' });
  }

  try {
    console.log('Authorization header present:', Boolean(token));
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'cybertips_jwt_secret_key_88442211');
    console.log('Decoded JWT:', decoded);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Account is suspended. Please contact administrator.' });
    }

    console.log('Authenticated User:', user.email);
    console.log('User ID:', user._id);
    req.user = user;
    req.is2faVerified = decoded.is2faVerified;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Token validation failed' });
  }
};

const verify2FA = (req, res, next) => {
  if (!req.is2faVerified) {
    return res.status(403).json({ success: false, message: '2FA verification pending', is2faRequired: true });
  }
  next();
};

module.exports = { protect, verify2FA };
