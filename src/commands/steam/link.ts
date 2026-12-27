import { type ChatInputCommandInteraction } from 'discord.js';
import { addSteamLink, addSteamLinkGuild, getSteamLink } from '../../db/database.js';
import { buildSteamProfileUrl, isVanityUrl, parseSteamAccountId } from '../../utils/steamId.js';
import { logger } from '../../utils/logger.js';
import { logPrefix } from '../../utils/interactionLocation.js';
import { getPrivateReplyFlags } from '../../utils/visibility.js';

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
        if (existingLink === accountId && interaction.inCachedGuild()) {
            addSteamLinkGuild(interaction.user.id, interaction.guildId);
        }
        await interaction.reply({
            content: `You're already linked to Steam account \`${existingLink}\`. Run \`/steam unlink\` first if you want to link a different account.`,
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
        : 'Run `/steam link` in a server with the bot to appear in its `/steam list-linked`.';
    await interaction.reply({
        content: `Linked to Steam account \`${accountId}\` — [profile](${buildSteamProfileUrl(accountId)}).\n${listingNote}`,
        flags: getPrivateReplyFlags(interaction),
    });
};
