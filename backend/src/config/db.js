const dns = require('node:dns');
const mongoose = require('mongoose');
const env = require('./env');

/**
 * Connect to MongoDB using Mongoose.
 * Equivalent to Spring Boot auto-configuring MongoClient from application.properties.
 */
async function connectDB(uri = env.mongoUri, options = {}) {
  if (!uri) {
    throw new Error(
      'MONGODB_URI is missing. Add it to backend/.env or RoomieLedger/atlas-credentials.env'
    );
  }

  // Some Windows/ISP/college routers refuse DNS SRV queries needed by mongodb+srv://.
  // Point Node's c-ares resolver to public DNS for SRV/TXT lookups.
  if (uri.startsWith('mongodb+srv://')) {
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch (_err) {
      // Ignore if environment disallows overriding DNS servers
    }
  }

  const conn = await mongoose.connect(uri, options);
  return conn;
}

module.exports = { connectDB };
