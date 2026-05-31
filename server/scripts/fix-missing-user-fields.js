const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://localhost:27017/cybertips';
    await mongoose.connect(connStr);
    console.log('Connected to MongoDB for data-fix');

    const res = await User.updateMany(
      { $or: [ { name: { $exists: false } }, { name: null }, { name: '' } ] },
      { $set: { name: 'Unnamed User' } }
    );

    console.log('Updated documents count:', res.modifiedCount || res.nModified || res.modified || 0);
    process.exit(0);
  } catch (err) {
    console.error('ERROR', err);
    process.exit(1);
  }
})();
