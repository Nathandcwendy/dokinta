/**
 * Fail-fast environment configuration loader and Zod validator.
 * Supports explicit `DB_*` variables as well as Railway's `MYSQL_URL` / `DATABASE_URL`
 * and `MYSQLHOST`/`MYSQLPORT`/`MYSQLUSER`/`MYSQLPASSWORD`/`MYSQLDATABASE` references (ADR-020).
 */
import 'dotenv/config';
import { z } from 'zod';

const booleanStringSchema = z.union([z.boolean(), z.string()]).transform((val) => {
  if (typeof val === 'boolean') return val;
  return val.toLowerCase() === 'true' || val === '1';
});

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),

  DB_HOST: z.string().min(1, 'DB_HOST (or MYSQL_URL / MYSQLHOST) is required'),
  DB_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
  DB_USER: z.string().min(1, 'DB_USER (or MYSQL_URL / MYSQLUSER) is required'),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().min(1, 'DB_NAME (or MYSQL_URL / MYSQLDATABASE) is required'),
  DB_SSL: booleanStringSchema.default(false),
  DB_SSL_REJECT_UNAUTHORIZED: booleanStringSchema.default(true),

  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must be at least 32 characters long for signing security'),
  JWT_EXPIRES_IN: z.string().min(1).default('24h'),

  SEED_ADMIN_EMAIL: z.string().email().default('admin@dokinta.health'),
  SEED_ADMIN_PASSWORD: z.string().min(8).default('ChangeMeAdmin123!'),
  SEED_ADMIN_NAME: z.string().min(2).default('Dokinta System Admin'),
});

export type EnvConfig = z.infer<typeof envSchema>;

/**
 * Extracts MySQL connection fields from a connection URL (`MYSQL_URL` or `DATABASE_URL`) when present.
 */
function parseMysqlUrl(rawUrl?: string): Partial<Record<string, string>> {
  if (!rawUrl) return {};
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'mysql:' && parsed.protocol !== 'mysql2:') {
      return {};
    }
    const dbName = parsed.pathname.replace(/^\//, '');
    return {
      ...(parsed.hostname ? { DB_HOST: parsed.hostname } : {}),
      ...(parsed.port ? { DB_PORT: parsed.port } : {}),
      ...(parsed.username ? { DB_USER: decodeURIComponent(parsed.username) } : {}),
      ...(parsed.password ? { DB_PASSWORD: decodeURIComponent(parsed.password) } : {}),
      ...(dbName ? { DB_NAME: decodeURIComponent(dbName) } : {}),
    };
  } catch {
    return {};
  }
}

/**
 * Parses and validates runtime environment variables.
 * Priority: explicit `DB_*` > `MYSQL_URL` / `DATABASE_URL` > Railway `MYSQL*` variables.
 * In `test` mode, provides safe placeholder defaults when a live `.env` file is absent.
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): EnvConfig {
  const isTest = source.NODE_ENV === 'test';
  const fromUrl = parseMysqlUrl(source.MYSQL_URL || source.DATABASE_URL);
  const fromRailwayVars: Partial<Record<string, string>> = {
    ...(source.MYSQLHOST ? { DB_HOST: source.MYSQLHOST } : {}),
    ...(source.MYSQLPORT ? { DB_PORT: source.MYSQLPORT } : {}),
    ...(source.MYSQLUSER ? { DB_USER: source.MYSQLUSER } : {}),
    ...(source.MYSQLPASSWORD !== undefined ? { DB_PASSWORD: source.MYSQLPASSWORD } : {}),
    ...(source.MYSQLDATABASE ? { DB_NAME: source.MYSQLDATABASE } : {}),
  };

  const merged: Record<string, string | undefined> = {
    ...(isTest
      ? {
          DB_HOST: '127.0.0.1',
          DB_USER: 'root',
          DB_NAME: 'dokinta_test_db',
          JWT_SECRET: 'test-only-jwt-secret-key-at-least-32-characters',
        }
      : {}),
    ...fromRailwayVars,
    ...fromUrl,
    ...source,
  };

  const parsed = envSchema.safeParse(merged);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  return parsed.data;
}

export const env: EnvConfig = loadEnv();
