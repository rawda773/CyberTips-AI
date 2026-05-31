const mongoose = require('mongoose');
const User = require('../models/User');
const bcrypt = require('bcrypt');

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
    const plain = 'AdminPass123!';
    const ok = await bcrypt.compare(plain, user.password);
    console.log('bcrypt.compare for admin ->', ok);
    process.exit(0);
  } catch (err) {
    console.error('ERR', err);
    process.exit(1);
  }
})();
