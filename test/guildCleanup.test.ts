import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Guild } from 'discord.js';
import {
    addSteamLink,
    getNewsChannel,
    getSteamLink,
    hasSeenPosts,
    markPostSeen,
    runInTransaction,
    setNewsChannel,
} from '../src/db/database.js';
import { handleGuildDelete } from '../src/guildCleanup.js';
import { captureConsole } from './helpers/console.js';

const fakeGuild = (id: string, available = true): Guild =>
    Object.assign(Object.create(Guild.prototype) as Guild, { id, available });

const storeGuildData = (guildId: string): void => {
    setNewsChannel(guildId, 'channel-1');
    markPostSeen(guildId, 'steam-rss', 'post-1');
};

const hasGuildData = (guildId: string): boolean =>
    getNewsChannel(guildId) !== null || hasSeenPosts(guildId, 'steam-rss');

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
