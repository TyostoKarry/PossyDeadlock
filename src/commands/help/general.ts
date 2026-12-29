import { EmbedBuilder } from 'discord.js';
import { VERSION } from '../../utils/version.js';
import { buildPolicyLinks } from './privacy.js';

export const buildInstallUrl = (applicationId: string): string =>
    `https://discord.com/oauth2/authorize?client_id=${applicationId}`;

export const buildGeneralEmbed = (applicationId: string): EmbedBuilder =>
    new EmbedBuilder()
        .setTitle('PossyDeadlock Help')
        .setDescription('A Discord bot for Deadlock — news, patch notes, and hero analytics.')
        .setColor(0x00b4d8)
        .addFields(
            {
                name: 'Data Sources',
                value: '- Steam RSS feed — official news and patch notes\n- Steam News API — third-party articles\n- [deadlock-api.com](https://deadlock-api.com) — hero stats',
            },
            {
                name: 'Command Groups',
                value: '- **News** — patch notes & config, in servers with the bot (Manage Server)\n- **Heroes** — hero stats, matchups, and lookups\n- **Steam** — link your Steam account',
            },
            {
                name: 'Add the Bot',
                value: `[Add it](${buildInstallUrl(applicationId)}) to a server, or to your account to use \`/heroes\`, \`/steam\` and \`/help\` in DMs too.`,
            },
            {
                name: 'Privacy',
                value: [
                    'See what the bot stores and how to delete it with `/help topic:Privacy`.',
                    buildPolicyLinks(),
                ]
                    .filter((line) => line !== null)
                    .join('\n'),
            },
        )
        .setFooter({
            text: `PossyDeadlock v${VERSION} • Use /help <topic> to see more about a specific topic.`,
        });
