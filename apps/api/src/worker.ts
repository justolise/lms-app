import { config } from 'dotenv';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module.js';

if (process.env.NODE_ENV !== 'production') {
  config({
    path: '../../.env',
    override: false,
  });
}

async function bootstrapWorker(): Promise<void> {
  process.env.WORKER_ENABLED = process.env.WORKER_ENABLED || 'true';
  const logger = new Logger('ComPlaceWorker');

  const app = await NestFactory.createApplicationContext(WorkerModule);
  app.enableShutdownHooks();

  logger.log('ComPlace background worker initialized');

  const shutdown = async (signal: string) => {
    logger.log(`Received ${signal}, shutting down worker gracefully...`);
    await app.close();
    process.exit(0);
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

bootstrapWorker().catch((error: unknown) => {
  console.error('Worker failed to start:', error);
  process.exit(1);
});
