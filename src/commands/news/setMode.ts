import { ChatInputCommandInteraction } from 'discord.js';
import { getNewsChannel, setNewsMode } from '../../db/database.js';
import { logger } from '../../utils/logger.js';
import { logPrefix } from '../../utils/interactionLocation.js';
import { getPrivateReplyFlags } from '../../utils/visibility.js';

export const handleSetMode = async (interaction: ChatInputCommandInteraction): Promise<void> => {
    const channelID = getNewsChannel(interaction.guildId!);
    if (!channelID) {
        await interaction.reply({
            content: 'Please set a news channel first with `/news set-channel`.',
            flags: getPrivateReplyFlags(interaction),
        });
        return;
    }

    const mode = interaction.options.getString('mode', true);
    setNewsMode(interaction.guildId!, mode);
    logger.info(`${logPrefix(interaction)} ${interaction.user.tag} set news mode to '${mode}'`);

    const label =
        mode === 'official'
            ? 'Official Valve patch notes only'
            : 'All news including third party articles';

    await interaction.reply({
        content: `News mode set to: **${label}**`,
        flags: getPrivateReplyFlags(interaction),
    });
};
