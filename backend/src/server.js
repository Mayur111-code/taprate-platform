const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { seedPlansAndAdmin, seedDemoData } = require('./seeds/seed');
const { Business } = require('./models');

async function start() {
  try {
    await connectDB();

    // Always ensure plans & initial super admin exist
    await seedPlansAndAdmin({ quiet: true });

    // In dev only, auto-seed demo businesses on fresh database for immediate preview
    if (!env.isProd && env.ALLOW_DEV_SEED_ON_BOOT) {
      const count = await Business.countDocuments();
      if (count === 0) {
        console.log('[BOOT] Fresh dev database detected — seeding realistic demo businesses...');
        await seedDemoData({ quiet: false });
      }
    }

    const server = app.listen(env.PORT, '0.0.0.0', () => {
      console.log(`[API] ${env.APP_NAME} server running on http://0.0.0.0:${env.PORT} (${env.NODE_ENV})`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[SHUTDOWN] Received ${signal}. Closing server gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[FATAL] Server failed to start:', err);
    process.exit(1);
  }
}

start();
