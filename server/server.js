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
          title: 'Enforce Unique Credentials',
          description: 'Always utilize distinct passwords across all systems. Reusing credentials increases vulnerability exponentially; a single breach compromises your entire identity.',
          category: 'Password',
          isSystem: true
        },
        {
          title: 'Identify Spear-Phishing Requests',
          description: 'Inspect emails carefully for domain alterations (e.g., paypa1.com vs paypal.com), urgent emotional appeal hooks, and requests for direct payments or MFA keys.',
          category: 'Phishing',
          isSystem: true
        },
        {
          title: 'Minimize Digital Footprints',
          description: 'Audit app permissions regularly and disable location tracking, contact access, or analytics sharing on portable devices when not strictly necessary.',
          category: 'Privacy',
          isSystem: true
        },
        {
          title: 'Isolate Endpoint Downloads',
          description: 'Always execute downloaded software inside a sandboxed environment first to check for spyware, adware, or ransomware payloads prior to main execution.',
          category: 'Malware',
          isSystem: true
        },
        {
          title: 'Look for HTTPS Certificates',
          description: 'Ensure sites use secure encryption TLS channels before inputting critical credit card details or credentials. Look for the padlock sign in your browser address bar.',
          category: 'Safe Browsing',
          isSystem: true
        },
        {
          title: 'Patch Hardware Firewalls',
          description: 'Keep local home routers, access points, and hardware firewalls updated with the latest manufacturer firmware to mitigate edge network compromises.',
          category: 'Device Security',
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

// Start server with retry on EADDRINUSE
const startServer = async (startPort, maxAttempts = 10) => {
  let port = parseInt(startPort, 10);
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const { serverInstance } = createServerInstance(port);

    try {
      await new Promise((resolve, reject) => {
        serverInstance.once('error', (err) => reject(err));
        serverInstance.listen(port, () => resolve());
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

      return; // started successfully
    } catch (err) {
      if (err && err.code === 'EADDRINUSE') {
        console.warn(`[SERVER] Port ${port} in use. Trying port ${port + 1}...`);
        port += 1; // try next port
        // slight delay before retrying
        await new Promise((r) => setTimeout(r, 200));
        continue;
      }

      console.error('[SERVER] Failed to start server:', err);
      process.exit(1);
    }
  }

  console.error(`[SERVER] Could not bind to a port after ${maxAttempts} attempts.`);
  process.exit(1);
};

startServer(PORT).catch((err) => {
  console.error('[SERVER] Unhandled error while starting server:', err);
  process.exit(1);
});
