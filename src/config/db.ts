import mongoose from 'mongoose';

const READY_STATE_LABELS: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let lastDbError: string | null = null;

export function getDbStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    status: READY_STATE_LABELS[readyState] ?? 'unknown',
    readyState,
    ...(readyState === 1 ? { name: mongoose.connection.name } : {}),
    ...(readyState !== 1 && lastDbError ? { error: lastDbError } : {}),
  };
}

export async function connectDB(options?: { exitOnError?: boolean }): Promise<typeof mongoose | null> {
  const exitOnError = options?.exitOnError ?? true;
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/topek_construction';

  try {
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      autoIndex: true,
    });

    lastDbError = null;
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);

    mongoose.connection.on('error', (err) => {
      lastDbError = err instanceof Error ? err.message : String(err);
      console.error('[Database] MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('[Database] MongoDB disconnected. Attempting reconnection...');
    });

    return conn;
  } catch (error) {
    lastDbError = error instanceof Error ? error.message : String(error);
    console.error('[Database] Fatal MongoDB connection error:', error);
    if (exitOnError) {
      process.exit(1);
    }
    return null;
  }
}
