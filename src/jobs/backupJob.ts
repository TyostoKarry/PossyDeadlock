import cron from 'node-cron';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { backupDatabase, backupFilePrefix } from '../db/database.js';
import { existsSync, readdirSync, unlinkSync } from 'fs';
import {
    parseBackupDate,
    selectBackupsToKeep,
    selectExpiredManualBackups,
} from '../utils/backupRetention.js';
import { logger } from '../utils/logger.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const defaultAutomaticBackupDir = join(__dirname, '../../data/backups/automatic');
const defaultManualBackupDir = join(__dirname, '../../data/backups/manual');

export const runBackup = (backupDir = defaultAutomaticBackupDir): void => {
    try {
        const backupPath = backupDatabase(backupDir);

        // Only this environment's backups, and only files the retention logic recognizes.
        const backups = readdirSync(backupDir).filter(
            (filename) =>
                filename.startsWith(backupFilePrefix) && parseBackupDate(filename) !== null,
        );
        const toKeep = selectBackupsToKeep(backups);
        const toDelete = backups.filter((filename) => !toKeep.has(filename));
        for (const filename of toDelete) unlinkSync(join(backupDir, filename));

        logger.info(`Backup job: wrote ${backupPath}, removed ${toDelete.length} old backups`);
    } catch (error) {
        logger.error('Backup job failed', error);
    }
};

// Backups hold Steam links that users may have deleted since, so manual ones don't stay forever.
export const deleteExpiredManualBackups = (backupDir = defaultManualBackupDir): void => {
    try {
        // Created by the first manual backup.
        if (!existsSync(backupDir)) return;

        const backups = readdirSync(backupDir).filter((filename) =>
            filename.startsWith(backupFilePrefix),
        );
        const expired = selectExpiredManualBackups(backups, new Date());
        for (const filename of expired) unlinkSync(join(backupDir, filename));

        if (expired.length > 0) {
            logger.info(`Backup job: removed ${expired.length} expired manual backups`);
        }
    } catch (error) {
        logger.error('Failed to remove expired manual backups', error);
    }
};

export const startBackupJob = (): void => {
    logger.info('Backup job started, running daily at 05:00');
    cron.schedule('0 5 * * *', () => {
        runBackup();
        deleteExpiredManualBackups();
    });
};
