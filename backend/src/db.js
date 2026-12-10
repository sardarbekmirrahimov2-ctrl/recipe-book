import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

// Ошибка соединения в простое не должна ронять процесс
pool.on('error', (err) => console.error('Postgres pool error:', err.message));

export const db = drizzle(pool, { schema });
