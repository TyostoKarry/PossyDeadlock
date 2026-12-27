import {
    ActionRowBuilder,
    ApplicationIntegrationType,
    ChatInputCommandInteraction,
    EmbedBuilder,
    InteractionContextType,
    SlashCommandBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuInteraction,
    StringSelectMenuOptionBuilder,
} from 'discord.js';
import { logger } from '../../utils/logger.js';
import { buildGeneralEmbed } from './general.js';
import { buildNewsHelpEmbed } from './news.js';
import { buildHeroesHelpEmbed } from './heroes.js';
import { buildDeadlockApiHelpEmbed } from './deadlockApi.js';
import { buildSteamHelpEmbed } from './steam.js';
import { logPrefix } from '../../utils/interactionLocation.js';
import { getPrivateReplyFlags } from '../../utils/visibility.js';
import { buildPrivacyHelpEmbed } from './privacy.js';

const TOPIC_SELECT_ID = 'help:topic';

const EMBED_BUILDERS: Record<string, (applicationId: string) => EmbedBuilder> = {
    general: buildGeneralEmbed,
    'deadlock-api': buildDeadlockApiHelpEmbed,
    heroes: buildHeroesHelpEmbed,
    news: buildNewsHelpEmbed,
    steam: buildSteamHelpEmbed,
    privacy: buildPrivacyHelpEmbed,
};

const TOPIC_OPTIONS = [
    { name: 'General', value: 'general' },
    { name: 'Deadlock API', value: 'deadlock-api' },
    { name: 'Heroes', value: 'heroes' },
    { name: 'News', value: 'news' },
    { name: 'Steam', value: 'steam' },
    { name: 'Privacy', value: 'privacy' },
];

const buildTopicSelectRow = (selected: string): ActionRowBuilder<StringSelectMenuBuilder> =>
    new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId(TOPIC_SELECT_ID)
            .setPlaceholder('Select a topic')
            .addOptions(
                TOPIC_OPTIONS.map((topicOption) =>
                    new StringSelectMenuOptionBuilder()
                        .setLabel(topicOption.name)
                        .setValue(topicOption.value)
                        .setDefault(topicOption.value === selected),
                ),
            ),
    );

export default {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Show help and command information')
        .setIntegrationTypes(
            ApplicationIntegrationType.GuildInstall,
            ApplicationIntegrationType.UserInstall,
        )
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
        .addStringOption((option) =>
            option
                .setName('topic')
                .setDescription('Show commands for a specific topic')
                .addChoices(...TOPIC_OPTIONS),
        ),

    execute: async (interaction: ChatInputCommandInteraction): Promise<void> => {
        const topic = interaction.options.getString('topic') ?? 'general';
        const embedBuilder = EMBED_BUILDERS[topic] ?? buildGeneralEmbed;

        logger.info(`${logPrefix(interaction)} ${interaction.user.tag} viewed help (${topic})`);
        await interaction.reply({
            embeds: [embedBuilder(interaction.client.application.id)],
            components: [buildTopicSelectRow(topic)],
            flags: getPrivateReplyFlags(interaction),
        });
    },

    handleSelectMenu: async (interaction: StringSelectMenuInteraction): Promise<void> => {
        const topic = interaction.values[0] ?? 'general';
        const embedBuilder = EMBED_BUILDERS[topic] ?? buildGeneralEmbed;

        await interaction.update({
            embeds: [embedBuilder(interaction.client.application.id)],
            components: [buildTopicSelectRow(topic)],
        });
    },
};
