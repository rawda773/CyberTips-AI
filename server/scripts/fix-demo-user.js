const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://localhost:27017/cybertips';
    await mongoose.connect(connStr);
    console.log('Connected to MongoDB for fix');
    const email = 'user@cybertips.ai';
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      console.log('User not found:', email);
      process.exit(0);
    }
    if (!user.name) {
      user.name = 'Demo User';
      await user.save({ validateBeforeSave: false });
      console.log('Added name to user');
    } else {
      console.log('User has name:', user.name);
    }
    process.exit(0);
  } catch (err) {
    console.error('ERROR', err);
    process.exit(1);
  }
})();
