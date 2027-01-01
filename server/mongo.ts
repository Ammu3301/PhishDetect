import mongoose from 'mongoose';

let mongoConnected = false;

export async function connectMongoIfConfigured(): Promise<boolean> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 4000,
    });
    mongoConnected = true;
    console.log('Connected to MongoDB via Mongoose (MERN Stack active).');
    return true;
  } catch (err) {
    mongoConnected = false;
    console.warn(
      'MongoDB connection unavailable; falling back to local SQLite store:',
      err instanceof Error ? err.message : String(err)
    );
    return false;
  }
}

export function isMongoConnected(): boolean {
  return mongoConnected && mongoose.connection.readyState === 1;
}
