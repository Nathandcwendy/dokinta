/**
 * Unit tests verifying fail-fast environment parsing for explicit DB_* variables
 * as well as Railway's `MYSQL_URL` and `MYSQLHOST` service references (ADR-020).
 */
import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env.js';

const validJwtSecret = 'railway-test-jwt-secret-with-more-than-32-chars';

describe('loadEnv (Railway & Local MySQL support)', () => {
  it('parses Railway MYSQL_URL into DB_* connection fields automatically', () => {
    const cfg = loadEnv({
      NODE_ENV: 'production',
      PORT: '8080',
      CORS_ORIGIN: 'https://dokinta-web.up.railway.app',
      MYSQL_URL: 'mysql://root:s3cr3t%21@mysql.railway.internal:3306/railway',
      JWT_SECRET: validJwtSecret,
    });

    expect(cfg.DB_HOST).toBe('mysql.railway.internal');
    expect(cfg.DB_PORT).toBe(3306);
    expect(cfg.DB_USER).toBe('root');
    expect(cfg.DB_PASSWORD).toBe('s3cr3t!');
    expect(cfg.DB_NAME).toBe('railway');
    expect(cfg.HOST).toBe('0.0.0.0');
    expect(cfg.PORT).toBe(8080);
  });

  it('falls back to Railway MYSQLHOST/MYSQLPORT/MYSQLUSER/MYSQLDATABASE variables', () => {
    const cfg = loadEnv({
      NODE_ENV: 'production',
      MYSQLHOST: 'mysql.railway.internal',
      MYSQLPORT: '3306',
      MYSQLUSER: 'root',
      MYSQLPASSWORD: 'pw',
      MYSQLDATABASE: 'railway',
      JWT_SECRET: validJwtSecret,
    });

    expect(cfg.DB_HOST).toBe('mysql.railway.internal');
    expect(cfg.DB_NAME).toBe('railway');
  });

  it('prefers explicit DB_* overrides over MYSQL_URL when both are provided', () => {
    const cfg = loadEnv({
      NODE_ENV: 'production',
      MYSQL_URL: 'mysql://root:pw@mysql.railway.internal:3306/railway',
      DB_NAME: 'dokinta_custom_db',
      JWT_SECRET: validJwtSecret,
    });

    expect(cfg.DB_HOST).toBe('mysql.railway.internal');
    expect(cfg.DB_NAME).toBe('dokinta_custom_db');
  });
});
