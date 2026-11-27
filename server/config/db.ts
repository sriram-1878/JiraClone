import mongoose from 'mongoose';

export type StorageMode = 'mongodb' | 'local-store';

let activeStorageMode: StorageMode = 'local-store';
let connectionErrorMessage: string | null = null;

export function getStorageMode(): StorageMode {
  return activeStorageMode;
}

export function getConnectionError(): string | null {
  return connectionErrorMessage;
}

export function isMongoConnected(): boolean {
  return activeStorageMode === 'mongodb' && mongoose.connection.readyState === 1;
}

/**
 * Connects to MongoDB Atlas when MONGODB_URI is provided.
 * Falls back cleanly to the server-side persistent JSON store when
 * MONGODB_URI is unconfigured (e.g., initial preview before Atlas setup).
 */
export async function connectDatabase(): Promise<StorageMode> {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    activeStorageMode = 'local-store';
    connectionErrorMessage = null;
    console.log('[DB] MONGODB_URI not configured. Running with server-side persistent store (data/flowboard-store.json).');
    return activeStorageMode;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 6000,
    });
    activeStorageMode = 'mongodb';
    connectionErrorMessage = null;
    console.log(`[DB] Connected to MongoDB Atlas: ${conn.connection.host}`);
    return activeStorageMode;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown MongoDB connection error';
    activeStorageMode = 'local-store';
    connectionErrorMessage = message;
    console.error(`[DB] MongoDB Atlas connection failed (${message}). Falling back to server-side persistent store.`);
    return activeStorageMode;
  }
}
