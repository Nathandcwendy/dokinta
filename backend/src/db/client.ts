/**
 * MySQL connection pool and Drizzle ORM client instance.
 * Configures UTC timezone handling so all DATETIME values serialize and compare consistently.
 */
import mysql from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import { env } from '../config/env.js';
import * as schema from './schema.js';

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Force UTC on every MySQL session so DATETIME columns stay timezone-consistent.
  timezone: 'Z',
  ...(env.DB_SSL ? { ssl: { rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED } } : {}),
});

export const db = drizzle(pool, { schema, mode: 'default' });

export type Database = typeof db;
export type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type DbExecutor = Database | DbTransaction;

/**
 * Verifies live connectivity to the MySQL server (used by `/api/v1/health` and startup checks).
 */
export async function checkDatabaseConnection(): Promise<boolean> {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    return true;
  } finally {
    connection.release();
  }
}

/**
 * Gracefully drains the MySQL connection pool during server shutdown or CLI scripts.
 */
export async function closeDatabasePool(): Promise<void> {
  await pool.end();
}
