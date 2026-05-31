const mongoose = require('mongoose');
const User = require('../server/models/User');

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
    console.log('Admin user:');
    console.log('  id:', user._id.toString());
    console.log('  name:', user.name);
    console.log('  email:', user.email);
    console.log('  role:', user.role);
    console.log('  status:', user.status);
    console.log('  password hash:', user.password ? user.password.substring(0, 40) + '...' : '(none)');
    process.exit(0);
  } catch (err) {
    console.error('ERR', err);
    process.exit(1);
  }
})();
