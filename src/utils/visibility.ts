import { MessageFlags } from 'discord.js';
import type {
    BaseInteraction,
    ChatInputCommandInteraction,
    SlashCommandSubcommandBuilder,
} from 'discord.js';
import { getInteractionLocation } from './interactionLocation.js';

const VISIBILITY_OPTION = 'visibility';

export const addVisibilityOption = (
    subcommand: SlashCommandSubcommandBuilder,
): SlashCommandSubcommandBuilder =>
    subcommand.addStringOption((option) =>
        option
            .setName(VISIBILITY_OPTION)
            .setDescription('Who can see the reply (default: only you)')
            .setRequired(false)
            .addChoices({ name: 'Private', value: 'private' }, { name: 'Public', value: 'public' }),
    );

const selectedPublicReply = (interaction: ChatInputCommandInteraction): boolean =>
    interaction.options.getString(VISIBILITY_OPTION) === 'public';

// Flags for a reply with the visibility option. In a server with the bot it follows the option.
// A server that hasn't added the bot always gets a private reply, so the bot never posts where it
// wasn't invited, and a DM gets a normal message, since nobody else is there.
export const getVisibilityFlags = (
    interaction: ChatInputCommandInteraction,
): MessageFlags.Ephemeral | undefined => {
    switch (getInteractionLocation(interaction)) {
        case 'server-with-bot':
            return selectedPublicReply(interaction) ? undefined : MessageFlags.Ephemeral;
        case 'server-without-bot':
            return MessageFlags.Ephemeral;
        case 'dm':
            return undefined;
    }
};

// Flags for a reply that is always private: only the user sees it in a server, and in a DM it's a
// normal message.
export const getPrivateReplyFlags = (
    interaction: BaseInteraction,
): MessageFlags.Ephemeral | undefined =>
    getInteractionLocation(interaction) === 'dm' ? undefined : MessageFlags.Ephemeral;

// Explains the private reply to someone who picked Public in a server that hasn't added the bot.
export const getPublicReplyUnavailableNote = (
    interaction: ChatInputCommandInteraction,
): { content: string } | Record<string, never> =>
    getInteractionLocation(interaction) === 'server-without-bot' && selectedPublicReply(interaction)
        ? {
              content: `-# Public replies only work in servers that have added ${interaction.client.user.username}.`,
          }
        : {};
