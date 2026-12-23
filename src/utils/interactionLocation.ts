import type { BaseInteraction } from 'discord.js';

// Where an interaction happened: a server with the bot, a server that hasn't added the bot
// (reached through a user install), or a DM. The bot caches every server it's in, so a cached
// server is one with the bot.
export type InteractionLocation = 'server-with-bot' | 'server-without-bot' | 'dm';

export const getInteractionLocation = (interaction: BaseInteraction): InteractionLocation => {
    if (interaction.inCachedGuild()) return 'server-with-bot';
    if (interaction.guildId !== null) return 'server-without-bot';
    return 'dm';
};

// The start of a log line, saying where the interaction happened.
export const logPrefix = (interaction: BaseInteraction): string => {
    const location = getInteractionLocation(interaction);
    switch (location) {
        case 'server-with-bot':
            return `[${interaction.guildId}]`;
        case 'server-without-bot':
            return `[${interaction.guildId}, not added]`;
        case 'dm':
            return `[DM]`;
    }
};
