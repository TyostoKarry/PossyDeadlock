import {
    EmbedBuilder,
    escapeMarkdown,
    type ChatInputCommandInteraction,
    type GuildMember,
} from 'discord.js';
import {
    deleteSteamLinkGuilds,
    getSteamLinkGuildIdsForUser,
    getSteamLinkGuildUserIds,
} from '../../db/database.js';
import { logger } from '../../utils/logger.js';
import { logPrefix } from '../../utils/interactionLocation.js';
import { getPrivateReplyFlags } from '../../utils/visibility.js';

const FETCH_CHUNK_SIZE = 100;
const MAX_LISTED = 100;

// In a server with the bot. The members listed in that server.
const listServerMembers = async (
    interaction: ChatInputCommandInteraction<'cached'>,
): Promise<void> => {
    try {
        const linkedIds = getSteamLinkGuildUserIds(interaction.guildId);
        const members: GuildMember[] = [];
        for (let i = 0; i < linkedIds.length; i += FETCH_CHUNK_SIZE) {
            const fetched = await interaction.guild.members.fetch({
                user: linkedIds.slice(i, i + FETCH_CHUNK_SIZE),
            });
            members.push(...fetched.values());
        }

        // Every lookup succeeded, so listed users who weren't found have left the server.
        const memberIds = new Set(members.map((member) => member.id));
        deleteSteamLinkGuilds(
            interaction.guildId,
            linkedIds.filter((id) => !memberIds.has(id)),
        );

        members.sort((a, b) => a.displayName.localeCompare(b.displayName));
        const listedMembers = members.slice(0, MAX_LISTED).map((member) => `<@${member.id}>`);
        const remainingMembers = members.length - listedMembers.length;

        const embed = new EmbedBuilder()
            .setTitle('Linked Steam accounts')
            .setColor(0x00b4d8)
            .setDescription(
                listedMembers.length === 0
                    ? 'Nobody is listed in this server yet. Use `/steam link` here to link your Steam account and appear in this list.'
                    : listedMembers.join('\n') +
                          (remainingMembers > 0 ? `\n…and ${remainingMembers} more` : ''),
            )
            .setFooter({ text: `${members.length} linked in this server` });

        logger.info(
            `${logPrefix(interaction)} ${interaction.user.tag} listed linked Steam accounts`,
        );
        await interaction.editReply({ embeds: [embed] });
    } catch (error) {
        logger.error('Failed to list linked Steam accounts', error);
        await interaction.editReply('Failed to list linked accounts.');
    }
};

// In a DM or a server without the bot. The servers where the user is listed. Each is checked,
// since the bot gets no event when a member leaves, and servers the user has left are removed.
const listOwnServers = async (interaction: ChatInputCommandInteraction): Promise<void> => {
    try {
        const guildNames: string[] = [];
        const leftGuildIds: string[] = [];
        for (const guildId of getSteamLinkGuildIdsForUser(interaction.user.id)) {
            const guild = interaction.client.guilds.cache.get(guildId);
            if (!guild) continue;

            const fetched = await guild.members.fetch({ user: [interaction.user.id] });
            if (fetched.size > 0) guildNames.push(guild.name);
            else leftGuildIds.push(guildId);
        }

        // Every lookup succeeded, so the servers where the user wasn't found are ones they left.
        for (const guildId of leftGuildIds) deleteSteamLinkGuilds(guildId, [interaction.user.id]);

        guildNames.sort((a, b) => a.localeCompare(b));
        const embed = new EmbedBuilder()
            .setTitle('Servers where you are listed')
            .setColor(0x00b4d8)
            .setDescription(
                guildNames.length === 0
                    ? "You aren't listed in any server yet. Use `/steam link` in a server with the bot to appear in its `/steam list-linked`."
                    : guildNames
                          .slice(0, MAX_LISTED)
                          .map((name) => escapeMarkdown(name))
                          .join('\n'),
            )
            .setFooter({ text: `Listed in ${guildNames.length} server(s)` });

        logger.info(`${logPrefix(interaction)} ${interaction.user.tag} listed their servers`);
        await interaction.editReply({ embeds: [embed] });
    } catch (error) {
        logger.error('Failed to list the servers a user is listed in', error);
        await interaction.editReply('Failed to list your servers.');
    }
};

export const handleListLinked = async (interaction: ChatInputCommandInteraction): Promise<void> => {
    await interaction.deferReply({ flags: getPrivateReplyFlags(interaction) });
    if (interaction.inCachedGuild()) await listServerMembers(interaction);
    else await listOwnServers(interaction);
};
