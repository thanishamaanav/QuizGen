import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

/**
 * Builds MongoDB URI dynamically if not directly provided in env
 */
export function buildMongoURI({ useSrv = true } = {}) {
  if (useSrv && process.env.MONGODB_URI) {
    return process.env.MONGODB_URI;
  }
  if (!useSrv && process.env.MONGODB_URI_WITH_PORT) {
    return process.env.MONGODB_URI_WITH_PORT;
  }

  if (!process.env.MONGO_USER || !process.env.MONGO_PASSWORD) {
  throw new Error('MONGO_USER and MONGO_PASSWORD must be set in environment variables');
  }

  const user = encodeURIComponent(process.env.MONGO_USER);
  const pass = encodeURIComponent(process.env.MONGO_PASSWORD);
  const host = process.env.MONGO_HOST || 'cluster0.yirlzgn.mongodb.net';
  const db = process.env.MONGO_DB || 'quiz_app';
  const port = process.env.MONGO_PORT || '27017';

  if (useSrv) {
    return `mongodb+srv://${user}:${pass}@${host}/${db}?retryWrites=true&w=majority`;
  }
  return `mongodb://${user}:${pass}@${host}:${port}/${db}?ssl=true&authSource=admin&retryWrites=true&w=majority`;
}

/**
 * Connect to MongoDB with automatic fallback and graceful degradation
 */
export async function connectDB() {
  const srvUri = buildMongoURI({ useSrv: true });
  const stdUri = buildMongoURI({ useSrv: false });

  try {
    const conn = await mongoose.connect(srvUri);
    console.log(`🍃 [MongoDB] Successfully connected to Cluster host: ${conn.connection.host}`);
    return conn;
  } catch (srvErr) {
    console.warn(`⚠️ [MongoDB] SRV connection attempt failed: ${srvErr.message}`);
    console.log('🔄 [MongoDB] Attempting fallback with standard URI and port...');

    try {
      const conn = await mongoose.connect(stdUri);
      console.log(`🍃 [MongoDB] Successfully connected via Standard Port URI: ${conn.connection.host}`);
      return conn;
    } catch (stdErr) {
      console.error(`❌ [MongoDB] All connection attempts failed: ${stdErr.message}`);
      console.log('⚡ [Backend] Running in resilient offline/fallback mode (mock data will be used if DB is unreachable).');
    }
  }
}

export default connectDB;
