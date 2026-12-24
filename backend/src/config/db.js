const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const env = require('./env');

let memoryServer = null;
let connectedUri = null;
let usingInMemory = false;

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return { uri: connectedUri, usingInMemory };
  }

  mongoose.set('strictQuery', true);

  let uri = env.MONGODB_URI;

  if (!uri) {
    if (env.isProd || !env.USE_IN_MEMORY_DB) {
      throw new Error('MONGODB_URI is not configured. Refusing to start embedded DB.');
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
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

function getDBInfo() {
  return {
    readyState: mongoose.connection.readyState,
    usingInMemory,
    name: mongoose.connection.name,
  };
}

module.exports = { connectDB, disconnectDB, getDBInfo };
