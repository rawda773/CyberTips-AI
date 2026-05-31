const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://localhost:27017/cybertips';
    await mongoose.connect(connStr);
    const email = process.env.ADMIN_EMAIL || 'admin@cybertips.ai';
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      console.log('Admin user not found:', email);
      process.exit(0);
    }
    user.password = process.env.ADMIN_PASSWORD || 'AdminPass123!';
    if (!user.name) user.name = 'Admin User';
    await user.save({ validateBeforeSave: false });
    console.log('Admin password reset and name ensured.');
    process.exit(0);
  } catch (err) {
    console.error('ERROR', err);
    process.exit(1);
  }
})();
