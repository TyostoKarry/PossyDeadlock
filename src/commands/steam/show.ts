import { EmbedBuilder, type ChatInputCommandInteraction } from 'discord.js';
import { getSteamLink, getSteamLinkGuildIdsForUser } from '../../db/database.js';
import { buildSteamProfileUrl, toSteamId64 } from '../../utils/steamId.js';
import { logger } from '../../utils/logger.js';
import { logPrefix } from '../../utils/interactionLocation.js';
import { getPrivateReplyFlags } from '../../utils/visibility.js';

export const handleShow = async (interaction: ChatInputCommandInteraction): Promise<void> => {
    const accountId = getSteamLink(interaction.user.id);
    if (accountId === null) {
        await interaction.reply({
            content: "You don't have a linked Steam account. Use `/steam link` to link one.",
            flags: getPrivateReplyFlags(interaction),
        });
        return;
    }

    const embed = new EmbedBuilder()
        .setTitle('Linked Steam account')
        .setURL(buildSteamProfileUrl(accountId))
        .setColor(0x00b4d8)
        .addFields(
            { name: 'Account ID', value: `\`${accountId}\``, inline: true },
            { name: 'SteamID64', value: `\`${toSteamId64(accountId)}\``, inline: true },
        );

    if (interaction.inCachedGuild()) {
        const isListed = getSteamLinkGuildIdsForUser(interaction.user.id).includes(
            interaction.guildId,
        );
        embed.addFields({
            name: 'Listed in this server',
            value: isListed
                ? 'Yes, in `/steam list-linked`.'
                : `No. Run \`/steam link\` here with \`${accountId}\` to appear in \`/steam list-linked\`.`,
        });
    }

    logger.info(`${logPrefix(interaction)} ${interaction.user.tag} viewed their Steam link`);
    await interaction.reply({ embeds: [embed], flags: getPrivateReplyFlags(interaction) });
};
