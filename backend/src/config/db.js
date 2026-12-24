const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const env = require('./env');

let memoryServer = null;
let connectedUri = null;
let usingInMemory = false;
let inFlightPromise = null;

/**
 * Connect to MongoDB, reusing the existing connection.
 *
 * - Local (`npm start` / `npm run dev`): connects once at boot as before.
 * - Vercel (serverless): connects lazily per cold start; the in-flight promise
 *   is cached for the lifetime of the function instance so concurrent warm
 *   invocations do not open multiple connections. Once connected, the existing
 *   mongoose connection is reused across warm invocations.
 *
 * The embedded in-memory MongoDB fallback is a local/dev convenience only and
 * is refused in production and on Vercel.
 */
async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return { uri: connectedUri, usingInMemory };
  }

  // De-duplicate concurrent connection attempts (e.g. parallel cold-start
  // invocations). A single in-flight promise is awaited by every caller.
  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = (async () => {
    mongoose.set('strictQuery', true);

    let uri = env.MONGODB_URI;

    if (!uri) {
      // Vercel (and production generally) must never start an embedded DB.
      if (env.isProd || !env.USE_IN_MEMORY_DB || process.env.VERCEL) {
        throw new Error(
          'MONGODB_URI is not configured. Refusing to start the embedded dev DB on this platform.'
        );
      }

      const { MongoMemoryServer } = require('mongodb-memory-server');
      const dbDir = path.resolve(__dirname, '../../.mongodb-data');
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      memoryServer = await MongoMemoryServer.create({
        binary: { version: '7.0.14' },
        instance: {
          dbPath: dbDir,
          storageEngine: 'wiredTiger',
        },
      });
      uri = memoryServer.getUri('vistar_dev');
      usingInMemory = true;
      console.log(`[DB] Started embedded MongoDB (dev persistent at backend/.mongodb-data): ${uri}`);
    } else {
      usingInMemory = false;
    }

    await mongoose.connect(uri, {
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 10000,
      autoIndex: !env.isProd,
    });

    connectedUri = uri;
    console.log(`[DB] Connected to MongoDB (${usingInMemory ? 'embedded dev' : 'external/Atlas'})`);
    return { uri: connectedUri, usingInMemory };
  })();

  try {
    return await inFlightPromise;
  } catch (err) {
    // Allow a later request to retry the connection.
    inFlightPromise = null;
    throw err;
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  inFlightPromise = null;
}

function getDBInfo() {
  return {
    readyState: mongoose.connection.readyState,
    usingInMemory,
    name: mongoose.connection.name,
  };
}

module.exports = { connectDB, disconnectDB, getDBInfo };
