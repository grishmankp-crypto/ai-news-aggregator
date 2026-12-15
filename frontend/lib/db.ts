import { Pool } from '@neondatabase/serverless';

let globalPool: Pool | null = null;

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set');
  }
  if (!globalPool) {
    globalPool = new Pool({ connectionString });
  }
  return globalPool;
}
