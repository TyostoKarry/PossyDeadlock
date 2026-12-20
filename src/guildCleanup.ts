import type { Guild } from 'discord.js';
import { deleteGuildData } from './db/database.js';
import { logger } from './utils/logger.js';

// The bot was removed from a server, or the server was deleted, so its news settings and seen
// posts aren't needed anymore. A failure is logged rather than thrown: it would otherwise crash
// the bot, and the data is harmless until the next startup removes it.
export const handleGuildDelete = (guild: Guild): void => {
    // During an outage discord.js sends GuildUnavailable instead, and the bot is still in the
    // server. Checked here too, so an outage can never delete a server's settings.
    if (!guild.available) return;

    try {
        deleteGuildData(guild.id);
        logger.info(`[${guild.id}] Removed from server, deleted its news settings and seen posts`);
    } catch (error) {
        logger.error(`[${guild.id}] Failed to delete data for a removed server`, error);
    }
};
