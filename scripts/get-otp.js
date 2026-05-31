const mongoose = require('mongoose');
const User = require('../server/models/User');

const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017/cybertips';

async function main() {
  const email = process.argv[2] || 'admin@cybertips.ai';
  await mongoose.connect(MONGO, { useNewUrlParser: true, useUnifiedTopology: true });
  const user = await User.findOne({ email: email.toLowerCase().trim() }).lean();
  if (!user) {
    console.error('User not found:', email);
    process.exit(2);
  }
  console.log('email:', user.email);
  console.log('otpCode:', user.otpCode);
  console.log('otpExpires:', user.otpExpires);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
