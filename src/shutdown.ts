import { logger } from './utils/logger.js';

// Logs a crash with its cause and exits with 1, so pm2 restarts the bot and the log shows why.
// The state after a crash can't be trusted, so this exits straight away without cleaning up.
export const exitOnCrash =
    (kind: string) =>
    (error: unknown): void => {
        logger.error(`${kind}, exiting`, error);
        process.exit(1);
    };
