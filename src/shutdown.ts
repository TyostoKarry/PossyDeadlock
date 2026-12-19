import cron from 'node-cron';
import type { Client } from 'discord.js';
import { logger } from './utils/logger.js';
import { closeDatabase } from './db/database.js';

// Logs a crash with its cause and exits with 1, so pm2 restarts the bot and the log shows why.
// The state after a crash can't be trusted, so this exits straight away without cleaning up.
export const exitOnCrash =
    (kind: string) =>
    (error: unknown): void => {
        logger.error(`${kind}, exiting`, error);
        process.exit(1);
    };

// Stops the scheduled jobs, disconnects from Discord and closes the database, then exits.
// A poll still running when the database closes logs an error, which is harmless here.
export const shutdown = async (client: Client, signal: string): Promise<void> => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    await cron.shutdown();
    await client.destroy();
    closeDatabase();
    process.exit(0);
};
