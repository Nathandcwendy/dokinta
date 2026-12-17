/**
 * Fail-fast environment configuration loader and Zod validator.
 * Loaded at startup so missing or malformed environment variables abort cleanly before traffic is served.
 */
import 'dotenv/config';
import { z } from 'zod';

const booleanStringSchema = z
  .union([z.boolean(), z.string()])
  .transform((val) => {
    if (typeof val === 'boolean') return val;
    return val.toLowerCase() === 'true' || val === '1';
  });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),

  DB_HOST: z.string().min(1, 'DB_HOST is required'),
  DB_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
  DB_USER: z.string().min(1, 'DB_USER is required'),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().min(1, 'DB_NAME is required'),
  DB_SSL: booleanStringSchema.default(false),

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
 * Parses and validates runtime environment variables.
 * In `test` mode, provides safe placeholder defaults when a live `.env` file is absent.
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): EnvConfig {
  const isTest = source.NODE_ENV === 'test';
  const candidate = isTest
    ? {
        DB_HOST: '127.0.0.1',
        DB_USER: 'root',
        DB_NAME: 'dokinta_test_db',
        JWT_SECRET: 'test-only-jwt-secret-key-at-least-32-characters',
        ...source,
      }
    : source;

  const parsed = envSchema.safeParse(candidate);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  return parsed.data;
}

export const env: EnvConfig = loadEnv();
