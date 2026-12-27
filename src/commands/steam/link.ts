import { type ChatInputCommandInteraction } from 'discord.js';
import { addSteamLink, addSteamLinkGuild, getSteamLink } from '../../db/database.js';
import { buildSteamProfileUrl, isVanityUrl, parseSteamAccountId } from '../../utils/steamId.js';
import { logger } from '../../utils/logger.js';
import { logPrefix } from '../../utils/interactionLocation.js';
import { getPrivateReplyFlags } from '../../utils/visibility.js';

const LIST_IN_SERVER_NOTE =
    'Run `/steam link` in a server with the bot to appear in its `/steam list-linked`.';

const handleExistingLink = (
    interaction: ChatInputCommandInteraction,
    existingLink: number,
    accountId: number,
): string => {
    if (existingLink !== accountId) {
        return `Your Discord account is already linked to Steam account \`${existingLink}\`. To be listed in a server, run \`/steam link\` there with that account. To link a different one, run \`/steam unlink\` first, which also removes you from every server's \`/steam list-linked\`.`;
    }

    if (!interaction.inCachedGuild()) {
        return `You're already linked to Steam account \`${existingLink}\`. ${LIST_IN_SERVER_NOTE}`;
    }

    if (!addSteamLinkGuild(interaction.user.id, interaction.guildId)) {
        return `You're already linked to Steam account \`${existingLink}\` and listed in this server.`;
    }

    logger.info(
        `${logPrefix(interaction)} ${interaction.user.tag} was listed with their existing Steam link`,
    );
    return `You're now listed in this server's \`/steam list-linked\`, using your existing link to Steam account \`${existingLink}\`.`;
};

export const handleLink = async (interaction: ChatInputCommandInteraction): Promise<void> => {
    const input = interaction.options.getString('steam', true);
    const accountId = parseSteamAccountId(input);
    if (accountId === null) {
        await interaction.reply({
            content: isVanityUrl(input)
                ? "Custom profile URLs (`steamcommunity.com/id/…`) aren't supported. Find your SteamID64 at <https://store.steampowered.com/account> and use that instead."
                : "That doesn't look like a Steam ID. Use your account ID, SteamID64, or a `steamcommunity.com/profiles/…` link.",
            flags: getPrivateReplyFlags(interaction),
        });
        return;
    }

    const existingLink = getSteamLink(interaction.user.id);
    if (existingLink !== null) {
        await interaction.reply({
            content: handleExistingLink(interaction, existingLink, accountId),
            flags: getPrivateReplyFlags(interaction),
        });
        return;
    }

    addSteamLink(interaction.user.id, accountId);
    if (interaction.inCachedGuild()) addSteamLinkGuild(interaction.user.id, interaction.guildId);
    logger.info(
        `${logPrefix(interaction)} ${interaction.user.tag} linked Steam account ${accountId}`,
    );
    const listingNote = interaction.inCachedGuild()
        ? "Other members can see that you've linked an account with `/steam list-linked`."
        : LIST_IN_SERVER_NOTE;
    await interaction.reply({
        content: `Linked to Steam account \`${accountId}\` — [profile](${buildSteamProfileUrl(accountId)}).\n${listingNote}`,
        flags: getPrivateReplyFlags(interaction),
    });
};
