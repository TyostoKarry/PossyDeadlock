import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MessageFlags } from 'discord.js';
import steam from '../../src/commands/steam/index.js';
import {
    addSteamLink,
    addSteamLinkGuild,
    getSteamLink,
    getSteamLinkGuildIdsForUser,
    getSteamLinkGuildUserIds,
} from '../../src/db/database.js';
import { captureConsole } from '../helpers/console.js';
import { chatInput, embedOf, onlyResponse, payloadOf } from '../helpers/interactions.js';
import type { CommandResponse } from '../helpers/interactions.js';
import type { InteractionLocation } from '../../src/utils/interactionLocation.js';

const ACCOUNT_ID = 22202;
const STEAM_ID_64 = '76561197960287930';

// Each test uses its own users, since the database is shared within this file.
let nextUser = 0;
const newUser = (): string => `steam-user-${++nextUser}`;

interface FakeMember {
    id: string;
    displayName: string;
}

// A server whose member fetches only return the given members, recording each request.
const guildWith = (members: FakeMember[]): { guild: unknown; requests: string[][] } => {
    const requests: string[][] = [];
    const guild = {
        members: {
            fetch: async ({ user }: { user: string[] }): Promise<Map<string, FakeMember>> => {
                requests.push(user);
                return new Map(
                    members
                        .filter(({ id }) => user.includes(id))
                        .map((member) => [member.id, member]),
                );
            },
        },
    };
    return { guild, requests };
};

const run = async (
    subcommand: string,
    userId: string,
    options: {
        strings?: Record<string, string>;
        guild?: unknown;
        guildId?: string;
        interactionLocation?: InteractionLocation;
        botGuilds?: Record<string, unknown>;
    } = {},
): Promise<CommandResponse[]> => {
    const { interaction, responses } = chatInput({
        commandName: 'steam',
        subcommand,
        userId,
        ...options,
    });
    await steam.execute(interaction);
    return responses;
};

const privateReply = (responses: CommandResponse[]): CommandResponse => {
    const response = onlyResponse(responses);
    assert.equal(payloadOf(response).flags, MessageFlags.Ephemeral);
    return response;
};

// A server the bot is in, whose member lookups find only the given users.
const botServer = (name: string, memberIds: string[]): unknown => ({
    name,
    members: {
        fetch: async ({ user }: { user: string[] }): Promise<Map<string, { id: string }>> =>
            new Map(memberIds.filter((id) => user.includes(id)).map((id) => [id, { id }])),
    },
});

describe('/steam listing', () => {
    it('lists a user in the server where they link', async (t) => {
        captureConsole(t);
        const user = newUser();
        await run('link', user, { strings: { steam: STEAM_ID_64 }, guildId: 'guild-link' });

        assert.ok(getSteamLinkGuildUserIds('guild-link').includes(user));
    });

    for (const subcommand of ['show', 'list-linked']) {
        it(`does not list a linked user who runs ${subcommand}`, async (t) => {
            captureConsole(t);
            const user = newUser();
            addSteamLink(user, ACCOUNT_ID);
            const { guild } = guildWith([{ id: user, displayName: 'Member' }]);
            await run(subcommand, user, { guild, guildId: `guild-${subcommand}` });

            assert.deepEqual(getSteamLinkGuildIdsForUser(user), []);
        });
    }

    it('lists a linked user who runs link again in a new server', async (t) => {
        captureConsole(t);
        const user = newUser();
        addSteamLink(user, ACCOUNT_ID);
        await run('link', user, { strings: { steam: STEAM_ID_64 }, guildId: 'guild-relink' });

        assert.ok(getSteamLinkGuildUserIds('guild-relink').includes(user));
    });

    it('does not list a linked user who runs link with a different account', async () => {
        const user = newUser();
        addSteamLink(user, 1);
        await run('link', user, { strings: { steam: STEAM_ID_64 }, guildId: 'guild-different' });

        assert.deepEqual(getSteamLinkGuildIdsForUser(user), []);
    });

    it('does not list a linked user who runs link with an invalid ID', async () => {
        const user = newUser();
        addSteamLink(user, ACCOUNT_ID);
        const reply = privateReply(
            await run('link', user, { strings: { steam: 'hello' }, guildId: 'guild-invalid' }),
        );

        assert.match(payloadOf(reply).content ?? '', /doesn't look like a Steam ID/);
        assert.deepEqual(getSteamLinkGuildIdsForUser(user), []);
    });

    it('does not list a user again after unlink', async (t) => {
        captureConsole(t);
        const user = newUser();
        addSteamLink(user, ACCOUNT_ID);
        await run('unlink', user, { guildId: 'guild-unlink' });

        assert.ok(!getSteamLinkGuildUserIds('guild-unlink').includes(user));
    });
});

describe('/steam link', () => {
    it('links the account and says others can see it', async (t) => {
        const output = captureConsole(t);
        const user = newUser();
        const reply = privateReply(await run('link', user, { strings: { steam: STEAM_ID_64 } }));
        assert.equal(
            payloadOf(reply).content,
            `Linked to Steam account \`${ACCOUNT_ID}\` — [profile](https://steamcommunity.com/profiles/${STEAM_ID_64}).\nOther members can see that you've linked an account with \`/steam list-linked\`.`,
        );
        assert.equal(getSteamLink(user), ACCOUNT_ID);
        assert.match(output.log[0] ?? '', /linked their Steam account$/);
    });

    it('refuses to replace an existing link and says what unlinking removes', async () => {
        const user = newUser();
        addSteamLink(user, 1);
        const reply = privateReply(await run('link', user, { strings: { steam: STEAM_ID_64 } }));
        assert.equal(
            payloadOf(reply).content,
            "Your Discord account is already linked to Steam account `1`. To be listed in a server, run `/steam link` there with that account. To link a different one, run `/steam unlink` first, which also removes you from every server's `/steam list-linked`.",
        );
        assert.equal(getSteamLink(user), 1);
    });

    for (const steam of [
        String(ACCOUNT_ID),
        STEAM_ID_64,
        `https://steamcommunity.com/profiles/${STEAM_ID_64}`,
    ]) {
        it(`says a linked user is now listed in a new server, given ${steam}`, async (t) => {
            const output = captureConsole(t);
            const user = newUser();
            addSteamLink(user, ACCOUNT_ID);
            const reply = privateReply(await run('link', user, { strings: { steam } }));
            assert.equal(
                payloadOf(reply).content,
                `You're now listed in this server's \`/steam list-linked\`, using your existing link to Steam account \`${ACCOUNT_ID}\`.`,
            );
            assert.match(output.log[0] ?? '', /was listed with their existing Steam link/);
        });
    }

    it('says when a linked user is already listed in the server', async () => {
        const user = newUser();
        addSteamLink(user, ACCOUNT_ID);
        addSteamLinkGuild(user, 'guild-again');
        const reply = privateReply(
            await run('link', user, { strings: { steam: STEAM_ID_64 }, guildId: 'guild-again' }),
        );
        assert.equal(
            payloadOf(reply).content,
            `You're already linked to Steam account \`${ACCOUNT_ID}\` and listed in this server.`,
        );
    });

    it('explains that custom profile URLs are not supported', async () => {
        const user = newUser();
        const reply = privateReply(
            await run('link', user, {
                strings: { steam: 'https://steamcommunity.com/id/someone' },
            }),
        );
        assert.match(payloadOf(reply).content ?? '', /Custom profile URLs .* aren't supported/);
        assert.equal(getSteamLink(user), null);
    });

    it('rejects input that is not a Steam ID', async () => {
        const user = newUser();
        const reply = privateReply(await run('link', user, { strings: { steam: 'hello' } }));
        assert.match(payloadOf(reply).content ?? '', /doesn't look like a Steam ID/);
        assert.equal(getSteamLink(user), null);
    });
});

describe('/steam unlink', () => {
    it('removes the link', async (t) => {
        captureConsole(t);
        const user = newUser();
        addSteamLink(user, ACCOUNT_ID);
        const reply = privateReply(await run('unlink', user));
        assert.equal(payloadOf(reply).content, 'Your Steam account has been unlinked.');
        assert.equal(getSteamLink(user), null);
    });

    it('says when there was nothing to unlink', async () => {
        const reply = privateReply(await run('unlink', newUser()));
        assert.equal(payloadOf(reply).content, "You don't have a linked Steam account.");
    });
});

describe('/steam show', () => {
    it('shows the linked account and how to be listed in the server', async (t) => {
        captureConsole(t);
        const user = newUser();
        addSteamLink(user, ACCOUNT_ID);
        const embed = embedOf(privateReply(await run('show', user)));
        assert.equal(embed.url, `https://steamcommunity.com/profiles/${STEAM_ID_64}`);
        assert.deepEqual(
            embed.fields?.map(({ name, value }) => [name, value]),
            [
                ['Account ID', `\`${ACCOUNT_ID}\``],
                ['SteamID64', `\`${STEAM_ID_64}\``],
                [
                    'Listed in this server',
                    `No. Run \`/steam link\` here with \`${ACCOUNT_ID}\` to appear in \`/steam list-linked\`.`,
                ],
            ],
        );
    });

    it('says when the user is listed in the server', async (t) => {
        captureConsole(t);
        const user = newUser();
        addSteamLink(user, ACCOUNT_ID);
        addSteamLinkGuild(user, 'guild-show-listed');
        const embed = embedOf(
            privateReply(await run('show', user, { guildId: 'guild-show-listed' })),
        );
        assert.deepEqual(embed.fields?.[2], {
            name: 'Listed in this server',
            value: 'Yes, in `/steam list-linked`.',
        });
    });

    for (const interactionLocation of ['dm', 'server-without-bot'] as const) {
        it(`leaves out the server listing (${interactionLocation})`, async (t) => {
            captureConsole(t);
            const user = newUser();
            addSteamLink(user, ACCOUNT_ID);
            const embed = embedOf(onlyResponse(await run('show', user, { interactionLocation })));
            assert.deepEqual(
                embed.fields?.map(({ name }) => name),
                ['Account ID', 'SteamID64'],
            );
        });
    }

    it('says when nothing is linked', async () => {
        const reply = privateReply(await run('show', newUser()));
        assert.equal(
            payloadOf(reply).content,
            "You don't have a linked Steam account. Use `/steam link` to link one.",
        );
    });

    it('replies with a normal message in a DM', async () => {
        const reply = onlyResponse(await run('show', newUser(), { interactionLocation: 'dm' }));
        assert.equal(payloadOf(reply).flags, undefined);
    });
});

describe('/steam list-linked', () => {
    // Links the given users if they aren't yet, and lists them in the server.
    const listIn = (guildId: string, ...users: string[]): void => {
        for (const user of users) {
            if (getSteamLink(user) === null) addSteamLink(user, 1);
            addSteamLinkGuild(user, guildId);
        }
    };

    const listedReply = (responses: CommandResponse[]): CommandResponse => {
        assert.deepEqual(
            responses.map(({ method }) => method),
            ['deferReply', 'editReply'],
        );
        assert.equal(payloadOf(responses[0] as CommandResponse).flags, MessageFlags.Ephemeral);
        return responses[1] as CommandResponse;
    };

    it('lists only members listed in this server, sorted by display name', async (t) => {
        captureConsole(t);
        // IDs sort the other way round, so sorting by ID would give the wrong order.
        listIn('guild-list', 'u-1', 'u-2');
        // A member who linked, but never used /steam in this server.
        listIn('guild-list-other', 'u-elsewhere');
        const { guild, requests } = guildWith([
            { id: 'u-1', displayName: 'Zed' },
            { id: 'u-2', displayName: 'amy' },
            { id: 'u-elsewhere', displayName: 'Bob' },
        ]);

        const embed = embedOf(
            listedReply(await run('list-linked', 'u-2', { guild, guildId: 'guild-list' })),
        );
        assert.equal(embed.description, '<@u-2>\n<@u-1>');
        assert.equal(embed.footer?.text, '2 linked in this server');
        assert.deepEqual(requests.flat().sort(), ['u-1', 'u-2']);
    });

    it('stops listing users who left the server and keeps their links', async (t) => {
        captureConsole(t);
        listIn('guild-left', 'u-stays', 'u-left');
        const { guild } = guildWith([{ id: 'u-stays', displayName: 'Stays' }]);

        await run('list-linked', 'u-stays', { guild, guildId: 'guild-left' });

        assert.deepEqual(getSteamLinkGuildUserIds('guild-left'), ['u-stays']);
        assert.equal(getSteamLink('u-left'), 1);
    });

    it('fetches members in chunks of 100 and lists at most 100', async (t) => {
        captureConsole(t);
        const users = Array.from({ length: 150 }, (_, i) => `bulk-${String(i).padStart(3, '0')}`);
        listIn('guild-bulk', ...users);
        const { guild, requests } = guildWith(users.map((id) => ({ id, displayName: id })));

        const embed = embedOf(
            listedReply(await run('list-linked', 'bulk-000', { guild, guildId: 'guild-bulk' })),
        );
        assert.deepEqual(
            requests.map((ids) => ids.length),
            [100, 50],
        );
        const lines = embed.description?.split('\n') ?? [];
        assert.equal(lines.length, 101);
        assert.equal(lines[100], '…and 50 more');
        assert.equal(embed.footer?.text, '150 linked in this server');
    });

    it('says when nobody is listed in the server', async (t) => {
        captureConsole(t);
        const { guild, requests } = guildWith([]);

        const embed = embedOf(
            listedReply(await run('list-linked', newUser(), { guild, guildId: 'guild-empty' })),
        );
        assert.match(embed.description ?? '', /^Nobody is listed in this server yet/);
        assert.equal(embed.footer?.text, '0 linked in this server');
        assert.deepEqual(requests, []);
    });

    it('says when members can not be fetched, and keeps everyone listed', async (t) => {
        const output = captureConsole(t);
        listIn('guild-fail', 'u-1');
        const guild = {
            members: {
                fetch: async (): Promise<never> => {
                    throw new Error('Missing Access');
                },
            },
        };

        const reply = listedReply(
            await run('list-linked', 'u-1', { guild, guildId: 'guild-fail' }),
        );
        assert.equal(payloadOf(reply).content, 'Failed to list linked accounts.');
        assert.match(output.error[0] ?? '', /Failed to list linked Steam accounts/);
        assert.deepEqual(getSteamLinkGuildUserIds('guild-fail'), ['u-1']);
    });
});

describe('/steam outside servers with the bot', () => {
    it('links in a DM without listing the user anywhere', async (t) => {
        captureConsole(t);
        const user = newUser();
        const reply = onlyResponse(
            await run('link', user, { strings: { steam: STEAM_ID_64 }, interactionLocation: 'dm' }),
        );

        assert.equal(getSteamLink(user), ACCOUNT_ID);
        assert.deepEqual(getSteamLinkGuildIdsForUser(user), []);
        assert.match(payloadOf(reply).content ?? '', /in a server with the bot to appear/);
    });

    for (const interactionLocation of ['dm', 'server-without-bot'] as const) {
        it(`tells a linked user where to run link to be listed (${interactionLocation})`, async () => {
            const user = newUser();
            addSteamLink(user, ACCOUNT_ID);
            const reply = onlyResponse(
                await run('link', user, { strings: { steam: STEAM_ID_64 }, interactionLocation }),
            );

            assert.equal(
                payloadOf(reply).content,
                `You're already linked to Steam account \`${ACCOUNT_ID}\`. Run \`/steam link\` in a server with the bot to appear in its \`/steam list-linked\`.`,
            );
            assert.deepEqual(getSteamLinkGuildIdsForUser(user), []);
        });
    }
});

describe('/steam list-linked outside servers with the bot', () => {
    // A linked user listed in the given servers.
    const listedUser = (...guildIds: string[]): string => {
        const user = newUser();
        addSteamLink(user, 1);
        for (const guildId of guildIds) addSteamLinkGuild(user, guildId);
        return user;
    };

    const ownServersReply = (responses: CommandResponse[]): CommandResponse => {
        assert.deepEqual(
            responses.map(({ method }) => method),
            ['deferReply', 'editReply'],
        );
        return responses[1] as CommandResponse;
    };

    it('lists the servers where the user is listed, sorted by name, as a normal DM', async (t) => {
        captureConsole(t);
        const user = listedUser('guild-zeta', 'guild-alpha');
        const responses = await run('list-linked', user, {
            interactionLocation: 'dm',
            botGuilds: {
                'guild-zeta': botServer('Zeta', [user]),
                'guild-alpha': botServer('alpha', [user]),
            },
        });

        assert.equal(payloadOf(responses[0] as CommandResponse).flags, undefined);
        const embed = embedOf(ownServersReply(responses));
        assert.equal(embed.description, 'alpha\nZeta');
        assert.equal(embed.footer?.text, 'Listed in 2 server(s)');
    });

    it('stops listing servers the user has left', async (t) => {
        captureConsole(t);
        const user = listedUser('guild-stay', 'guild-gone');
        const responses = await run('list-linked', user, {
            interactionLocation: 'dm',
            botGuilds: {
                'guild-stay': botServer('Stay', [user]),
                'guild-gone': botServer('Gone', []),
            },
        });

        assert.equal(embedOf(ownServersReply(responses)).description, 'Stay');
        assert.deepEqual(getSteamLinkGuildIdsForUser(user), ['guild-stay']);
    });

    it('skips servers the bot is no longer in and keeps their rows', async (t) => {
        captureConsole(t);
        const user = listedUser('guild-bot-left');
        const responses = await run('list-linked', user, { interactionLocation: 'dm' });

        assert.match(
            embedOf(ownServersReply(responses)).description ?? '',
            /^You aren't listed in any server yet/,
        );
        assert.deepEqual(getSteamLinkGuildIdsForUser(user), ['guild-bot-left']);
    });

    it('removes nothing when a lookup fails', async (t) => {
        const output = captureConsole(t);
        const user = listedUser('guild-ok', 'guild-fail');
        const responses = await run('list-linked', user, {
            interactionLocation: 'dm',
            botGuilds: {
                'guild-ok': botServer('Ok', []),
                'guild-fail': {
                    name: 'Fail',
                    members: {
                        fetch: async (): Promise<never> => {
                            throw new Error('Missing Access');
                        },
                    },
                },
            },
        });

        assert.equal(payloadOf(ownServersReply(responses)).content, 'Failed to list your servers.');
        assert.match(output.error[0] ?? '', /Failed to list the servers a user is listed in/);
        assert.deepEqual(getSteamLinkGuildIdsForUser(user).sort(), ['guild-fail', 'guild-ok']);
    });

    it('replies privately in a server without the bot', async (t) => {
        captureConsole(t);
        const responses = await run('list-linked', newUser(), {
            interactionLocation: 'server-without-bot',
            guildId: 'guild-x',
        });

        assert.equal(payloadOf(responses[0] as CommandResponse).flags, MessageFlags.Ephemeral);
    });
});
