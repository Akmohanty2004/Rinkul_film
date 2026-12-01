import dns from 'node:dns';
import mongoose from 'mongoose';

export async function connectDb(uri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
  } catch (err) {
    if (
      uri.startsWith('mongodb+srv://') &&
      (err?.code === 'ECONNREFUSED' || err?.message?.includes('querySrv'))
    ) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
      });
    } else {
      throw err;
    }
  }
  return mongoose.connection;
}

export async function disconnectDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
