import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { type Client, Collection, Guild } from 'discord.js';
import {
    addSteamLink,
    getNewsChannel,
    getSteamLink,
    getStoredGuildIds,
    hasSeenPosts,
    markPostSeen,
    runInTransaction,
    setNewsChannel,
} from '../src/db/database.js';
import { handleGuildDelete, removeDataForLeftGuilds } from '../src/guildCleanup.js';
import { captureConsole } from './helpers/console.js';

const fakeGuild = (id: string, available = true): Guild =>
    Object.assign(Object.create(Guild.prototype) as Guild, { id, available });

const storeGuildData = (guildId: string): void => {
    setNewsChannel(guildId, 'channel-1');
    markPostSeen(guildId, 'steam-rss', 'post-1');
};

const hasGuildData = (guildId: string): boolean =>
    getNewsChannel(guildId) !== null || hasSeenPosts(guildId, 'steam-rss');

// A client whose cache holds the given servers, as after login.
const clientInGuilds = (guilds: Guild[]): Client<true> =>
    ({
        guilds: { cache: new Collection(guilds.map((guild) => [guild.id, guild])) },
    }) as unknown as Client<true>;

describe('handleGuildDelete', () => {
    it("deletes a removed server's data and logs it", (t) => {
        const output = captureConsole(t);
        storeGuildData('guild-left');

        handleGuildDelete(fakeGuild('guild-left'));

        assert.equal(hasGuildData('guild-left'), false);
        assert.match(output.log[0] ?? '', /\[INFO\] \[guild-left\] Removed from server/);
    });

    it('keeps the data of an unavailable server', (t) => {
        captureConsole(t);
        storeGuildData('guild-outage');

        handleGuildDelete(fakeGuild('guild-outage', false));

        assert.equal(hasGuildData('guild-outage'), true);
    });

    it('keeps Steam links', (t) => {
        captureConsole(t);
        addSteamLink('user-in-left-guild', 12345);
        storeGuildData('guild-left-2');

        handleGuildDelete(fakeGuild('guild-left-2'));

        assert.equal(getSteamLink('user-in-left-guild'), 12345);
    });

    it('logs a database error instead of throwing it', (t) => {
        const output = captureConsole(t);
        storeGuildData('guild-left-3');

        // Inside a transaction, deleteGuildData's own BEGIN fails.
        runInTransaction(() => handleGuildDelete(fakeGuild('guild-left-3')));

        assert.equal(hasGuildData('guild-left-3'), true);
        assert.match(
            output.error[0] ?? '',
            /\[ERROR\] \[guild-left-3\] Failed to delete data for a removed server$/,
        );
    });
});

describe('removeDataForLeftGuilds', () => {
    it('deletes the data of servers the bot is no longer in and keeps the rest', (t) => {
        const output = captureConsole(t);
        storeGuildData('guild-sweep-left');
        markPostSeen('guild-sweep-seen-only', 'steam-rss', 'post-1');
        storeGuildData('guild-sweep-kept');
        storeGuildData('guild-sweep-unavailable');

        removeDataForLeftGuilds(
            clientInGuilds([
                fakeGuild('guild-sweep-kept'),
                fakeGuild('guild-sweep-unavailable', false),
            ]),
        );

        assert.equal(hasGuildData('guild-sweep-left'), false);
        assert.equal(hasGuildData('guild-sweep-seen-only'), false);
        assert.equal(hasGuildData('guild-sweep-kept'), true);
        assert.equal(hasGuildData('guild-sweep-unavailable'), true);
        assert.match(output.log[0] ?? '', /\[INFO\] Deleted the data of \d+ server\(s\)/);
    });

    it('keeps Steam links', (t) => {
        captureConsole(t);
        addSteamLink('user-in-swept-guild', 12345);
        storeGuildData('guild-sweep-left-2');

        removeDataForLeftGuilds(clientInGuilds([]));

        assert.equal(getSteamLink('user-in-swept-guild'), 12345);
    });

    it('logs nothing when the bot is still in every stored server', (t) => {
        const output = captureConsole(t);
        storeGuildData('guild-sweep-stayed');

        removeDataForLeftGuilds(
            clientInGuilds(getStoredGuildIds().map((guildId) => fakeGuild(guildId))),
        );

        assert.equal(hasGuildData('guild-sweep-stayed'), true);
        assert.deepEqual(output.log, []);
    });

    it('logs a database error instead of throwing it', (t) => {
        const output = captureConsole(t);
        storeGuildData('guild-sweep-error');

        // Inside a transaction, deleteGuildData's own BEGIN fails.
        runInTransaction(() => removeDataForLeftGuilds(clientInGuilds([])));

        assert.equal(hasGuildData('guild-sweep-error'), true);
        assert.match(
            output.error[0] ?? '',
            /\[ERROR\] Failed to delete data for servers the bot was removed from$/,
        );
    });
});
