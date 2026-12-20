import type { Client, Guild } from 'discord.js';
import { deleteGuildData, getStoredGuildIds } from './db/database.js';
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

// Deletes the data of servers the bot was removed from while it was offline, when no GuildDelete
// arrived. Every server the bot is in is in the cache after login, unavailable ones too, so only
// servers it has left are deleted. Errors are logged rather than thrown: this runs before the
// news pollers start, and a throw here would crash the bot on every start.
export const removeDataForLeftGuilds = (client: Client<true>): void => {
    try {
        const leftGuildIds = getStoredGuildIds().filter(
            (guildId) => !client.guilds.cache.has(guildId),
        );
        if (leftGuildIds.length === 0) return;

        for (const guildId of leftGuildIds) deleteGuildData(guildId);
        logger.info(
            `Deleted the data of ${leftGuildIds.length} server(s) the bot was removed from while offline`,
        );
    } catch (error) {
        logger.error('Failed to delete data for servers the bot was removed from', error);
    }
};
