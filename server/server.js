require('dotenv').config();
const http = require('http');
const socketio = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');
const User = require('./models/User');
const Tip = require('./models/Tip');
const { fetchHackerNews } = require('./services/news.service');
const { corsOptions } = require('./config/security');

const PORT = process.env.PORT || 6000;

// Connect to MongoDB
connectDB();

// Helper to create HTTP server + Socket.IO for a given port
const createServerInstance = (port) => {
  const serverInstance = http.createServer(app);
  const ioInstance = socketio(serverInstance, { cors: corsOptions });
  require('./sockets/chat.socket')(ioInstance);
  return { serverInstance, ioInstance };
};

// Seeding Script
const seedDatabase = async () => {
  try {
    // 1. Seed Admin User
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@cybertips.ai';
    const adminPassword = process.env.ADMIN_PASSWORD || 'AdminPass123!';
    
    let adminExists = await User.findOne({ email: adminEmail });
    if (!adminExists) {
      console.log('[SEED] Seeding Admin user account...');
      await User.create({
        name: 'John Doe (Admin)',
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        status: 'active'
      });
      console.log(`[SEED] Admin seeded with: ${adminEmail} / ${adminPassword}`);
    }

    // 2. Seed Default User
    const demoEmail = 'user@cybertips.ai';
    const demoPassword = 'UserPass123!';
    let userExists = await User.findOne({ email: demoEmail });
    if (!userExists) {
      console.log('[SEED] Seeding demo user account...');
      await User.create({
        name: 'Jane Smith',
        email: demoEmail,
        password: demoPassword,
        role: 'user',
        status: 'active'
      });
      console.log(`[SEED] Demo user seeded with: ${demoEmail} / ${demoPassword}`);
    }

    // 3. Seed System Cybersecurity Tips
    const tipsCount = await Tip.countDocuments({ isSystem: true });
    if (tipsCount === 0) {
      console.log('[SEED] Seeding system cybersecurity tips...');
      const systemTips = [
        {
          title: 'Enforce Unique Credential Hygiene',
          description: 'Always use distinct passwords for every account and protect access with MFA. Reuse creates a chain of compromise across services.',
          category: 'Password Security',
          isSystem: true
        },
        {
          title: 'Identify Spear-Phishing Requests',
          description: 'Inspect emails carefully for domain alterations, urgent emotional hooks, and requests for confidential data. When in doubt, verify the sender by calling a known trusted number.',
          category: 'Phishing Awareness',
          isSystem: true
        },
        {
          title: 'Recognize Social Manipulation Attempts',
          description: 'Treat unsolicited requests for credentials, policy overrides, or urgent privileged actions as potential social engineering. Confirm identity through separate channels before responding.',
          category: 'Social Engineering',
          isSystem: true
        },
        {
          title: 'Isolate Suspicious Attachments',
          description: 'Scan email attachments and downloads in a sandboxed environment. Avoid opening unexpected files even if they appear to come from a known contact.',
          category: 'Malware Protection',
          isSystem: true
        },
        {
          title: 'Look for HTTPS Certificates',
          description: 'Ensure sites use secure encryption TLS channels before submitting credentials or financial data. Confirm the certificate is valid and the domain is correct.',
          category: 'Safe Browsing',
          isSystem: true
        },
        {
          title: 'Harden Email Security',
          description: 'Implement SPF, DKIM, and DMARC for your domain and educate your team to verify suspicious email senders before taking action.',
          category: 'Email Security',
          isSystem: true
        }
      ];

      await Tip.insertMany(systemTips);
      console.log('[SEED] Seeded 6 cybersecurity tips successfully.');
    }
  } catch (err) {
    console.error('[SEED] Database seeding failed:', err.message);
  }
};

// Start server and require exact localhost port binding
const startServer = async (startPort) => {
  const port = parseInt(startPort, 10);
  const { serverInstance } = createServerInstance(port);

  try {
    await new Promise((resolve, reject) => {
      serverInstance.once('error', (err) => reject(err));
      serverInstance.listen(port, '127.0.0.1', () => resolve());
    });

    console.log(`[SERVER] Running in ${process.env.NODE_ENV || 'development'} mode on port ${port}`);

    // Run Database Seeding
    await seedDatabase();

    // Run initial news sync and repeat every hour
    console.log('[NEWS] Initiating automated Hacker News synchronization...');
    await fetchHackerNews();
    setInterval(async () => {
      console.log('[NEWS] Periodic synchronization triggered...');
      await fetchHackerNews();
    }, 60 * 60 * 1000); // 1 hour
  } catch (err) {
    if (err && err.code === 'EADDRINUSE') {
      console.error(`[SERVER] Localhost port ${port} is already in use. Stop the other service or set PORT to a different value.`);
      process.exit(1);
    }

    console.error('[SERVER] Failed to start server:', err);
    process.exit(1);
  }
};

startServer(PORT).catch((err) => {
  console.error('[SERVER] Unhandled error while starting server:', err);
  process.exit(1);
});
