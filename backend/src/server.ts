/**
 * HTTP server entrypoint.
 * Validates environment config at import time, starts Express, and handles graceful shutdown.
 */
import { app } from './app.js';
import { env } from './config/env.js';
import { closeDatabasePool } from './db/client.js';

const server = app.listen(env.PORT, env.HOST, () => {
  console.info(
    JSON.stringify({
      level: 'info',
      event: 'server_started',
      env: env.NODE_ENV,
      host: env.HOST,
      port: env.PORT,
    }),
  );
});

async function shutdown(signal: string): Promise<void> {
  console.info(`Received ${signal}; shutting down Dokinta API gracefully...`);
  server.close(async () => {
    await closeDatabasePool();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
