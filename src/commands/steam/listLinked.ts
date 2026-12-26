import { EmbedBuilder, type ChatInputCommandInteraction, type GuildMember } from 'discord.js';
import { deleteSteamLinkGuilds, getSteamLinkGuildUserIds } from '../../db/database.js';
import { logger } from '../../utils/logger.js';
import { logPrefix } from '../../utils/interactionLocation.js';
import { getPrivateReplyFlags } from '../../utils/visibility.js';

const FETCH_CHUNK_SIZE = 100;
const MAX_LISTED = 100;

export const handleListLinked = async (interaction: ChatInputCommandInteraction): Promise<void> => {
    await interaction.deferReply({ flags: getPrivateReplyFlags(interaction) });

    try {
        const linkedIds = getSteamLinkGuildUserIds(interaction.guildId!);
        const members: GuildMember[] = [];
        for (let i = 0; i < linkedIds.length; i += FETCH_CHUNK_SIZE) {
            const fetched = await interaction.guild!.members.fetch({
                user: linkedIds.slice(i, i + FETCH_CHUNK_SIZE),
            });
            members.push(...fetched.values());
        }

        // Every lookup succeeded, so listed users who weren't found have left the server.
        const memberIds = new Set(members.map((member) => member.id));
        deleteSteamLinkGuilds(
            interaction.guildId!,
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
