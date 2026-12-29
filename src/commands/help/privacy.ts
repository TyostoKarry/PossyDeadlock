import { EmbedBuilder } from 'discord.js';

// Links to the policy and terms of whoever runs this bot, from .env. There's no default, so a copy
// run by someone else never sends its users to another operator's policy.
export const buildPolicyLinks = (): string | null => {
    const links: string[] = [];
    if (process.env.PRIVACY_URL) links.push(`[Privacy Policy](${process.env.PRIVACY_URL})`);
    if (process.env.TERMS_URL) links.push(`[Terms of Service](${process.env.TERMS_URL})`);
    return links.length > 0 ? links.join(' • ') : null;
};

// Only says what's true for every copy of the bot. How long logs are kept and who hosts the bot
// depend on who runs it, and belong in their policy.
export const buildPrivacyHelpEmbed = (): EmbedBuilder =>
    new EmbedBuilder()
        .setTitle('Privacy')
        .setDescription('What the bot stores and how to delete it.')
        .setColor(0x00b4d8)
        .addFields(
            {
                name: 'What it stores',
                value: '- **Your Steam link** — your Discord user ID and Steam account ID, only if you use `/steam link`\n- **Where you are listed** — the servers where you used `/steam link`\n- **Server settings** — news channel, news mode, ping role, and which posts the server has seen\n- **Logs** — your username and the commands you use',
            },
            {
                name: 'What it does not store',
                value: 'Messages or member lists.',
            },
            {
                name: 'Delete your data',
                value: '- **Your Steam link** — use `/steam unlink`, in a server or in DMs. It also removes you from every server list.\n- **Server settings** — remove the bot from the server.\n\nDeleted data can stay in logs and backups for a while.',
            },
            {
                name: 'Policy and Terms',
                value:
                    buildPolicyLinks() ??
                    'Whoever runs this bot has not linked a privacy policy or terms of service.',
            },
        );
