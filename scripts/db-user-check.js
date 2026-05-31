const mongoose = require('mongoose');
const User = require('../server/models/User');
const bcrypt = require('bcrypt');

(async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://localhost:27017/cybertips';
    await mongoose.connect(connStr, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB for user check');
    const email = 'user@cybertips.ai';
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      console.log('User not found:', email);
      process.exit(0);
    }
    console.log('User found:', { email: user.email, role: user.role, status: user.status, createdAt: user.createdAt });
    console.log('Stored password hash:', user.password);
    const match = await bcrypt.compare('UserPass123!', user.password);
    console.log('bcrypt.compare(UserPass123!) =>', match);
    process.exit(0);
  } catch (err) {
    console.error('ERROR', err);
    process.exit(1);
  }
})();
