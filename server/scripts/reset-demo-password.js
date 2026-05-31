const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://localhost:27017/cybertips';
    await mongoose.connect(connStr);
    console.log('Connected to MongoDB');
    const email = 'user@cybertips.ai';
    let user = await User.findOne({ email }).select('+password');
    if (!user) {
      console.log('User not found:', email);
      process.exit(0);
    }
    user.password = 'UserPass123!';
    // Skip full validation to avoid issues if some required fields are missing in this context
    await user.save({ validateBeforeSave: false });
    console.log('Password reset for', email);
    process.exit(0);
  } catch (err) {
    console.error('ERROR', err);
    process.exit(1);
  }
})();
