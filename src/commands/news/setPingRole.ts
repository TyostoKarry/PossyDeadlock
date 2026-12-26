import { ChatInputCommandInteraction, Role } from 'discord.js';
import { getNewsChannel, setPingRole } from '../../db/database.js';
import { logger } from '../../utils/logger.js';
import { pingRoleMention } from '../../utils/formatUtils.js';
import { canMentionEveryone, isNewsPostChannel } from '../../utils/newsPermissions.js';
import { logPrefix } from '../../utils/interactionLocation.js';
import { getPrivateReplyFlags } from '../../utils/visibility.js';

export const handleSetPingRole = async (
    interaction: ChatInputCommandInteraction,
): Promise<void> => {
    const channelId = getNewsChannel(interaction.guildId!);
    if (!channelId) {
        await interaction.reply({
            content: 'Please set a news channel first with `/news set-channel`.',
            flags: getPrivateReplyFlags(interaction),
        });
        return;
    }

    const role = interaction.options.getRole('role');

    if (!role) {
        setPingRole(interaction.guildId!, null);
        logger.info(`${logPrefix(interaction)} ${interaction.user.tag} cleared ping role`);
        await interaction.reply({
            content: 'Ping role cleared — no role will be pinged on new posts.',
            flags: getPrivateReplyFlags(interaction),
        });
        return;
    }

    if (!(role instanceof Role)) {
        await interaction.reply({
            content: 'Please select a valid role.',
            flags: getPrivateReplyFlags(interaction),
        });
        return;
    }

    if (role.id === interaction.guildId) {
        const channel = interaction.guild?.channels.cache.get(channelId);
        if (!isNewsPostChannel(channel) || !canMentionEveryone(channel)) {
            await interaction.reply({
                content: `The bot can't ping @everyone in <#${channelId}>. It's missing this permission there: Mention Everyone.`,
                flags: getPrivateReplyFlags(interaction),
            });
            return;
        }
    }

    setPingRole(interaction.guildId!, role.id);
    logger.info(`${logPrefix(interaction)} ${interaction.user.tag} set ping role to @${role.name}`);

    await interaction.reply({
        content: `${pingRoleMention(role.id, interaction.guildId!)} will now be pinged when new Deadlock news is posted.`,
        flags: getPrivateReplyFlags(interaction),
    });
};
