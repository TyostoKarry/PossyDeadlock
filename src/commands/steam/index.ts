import {
    ApplicationIntegrationType,
    ChatInputCommandInteraction,
    InteractionContextType,
    SlashCommandBuilder,
} from 'discord.js';
import { handleLink } from './link.js';
import { handleUnlink } from './unlink.js';
import { handleShow } from './show.js';
import { handleListLinked } from './listLinked.js';
import { addSteamLinkGuild } from '../../db/database.js';

export default {
    data: new SlashCommandBuilder()
        .setName('steam')
        .setDescription('Link your Steam account to your Discord account')
        .setIntegrationTypes(
            ApplicationIntegrationType.GuildInstall,
            ApplicationIntegrationType.UserInstall,
        )
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
        .addSubcommand((sub) =>
            sub
                .setName('link')
                .setDescription('Link your Steam account')
                .addStringOption((option) =>
                    option
                        .setName('steam')
                        .setDescription(
                            'Your Steam account ID, SteamID64, or steamcommunity.com/profiles/ link',
                        )
                        .setRequired(true),
                ),
        )
        .addSubcommand((sub) =>
            sub.setName('unlink').setDescription('Remove your linked Steam account'),
        )
        .addSubcommand((sub) =>
            sub.setName('show').setDescription('Show your linked Steam account'),
        )
        .addSubcommand((sub) =>
            sub
                .setName('list-linked')
                .setDescription(
                    'List members who used /steam link here, or in DMs, the servers you are listed in',
                ),
        ),

    execute: async (interaction: ChatInputCommandInteraction): Promise<void> => {
        const sub = interaction.options.getSubcommand();

        // Using /steam in a server is how a linked user agrees to be listed there. Only in servers
        // with the bot: it can't list members of a server it isn't in.
        if (sub !== 'unlink' && interaction.inCachedGuild()) {
            addSteamLinkGuild(interaction.user.id, interaction.guildId);
        }

        if (sub === 'link') await handleLink(interaction);
        else if (sub === 'unlink') await handleUnlink(interaction);
        else if (sub === 'show') await handleShow(interaction);
        else if (sub === 'list-linked') await handleListLinked(interaction);
    },
};
