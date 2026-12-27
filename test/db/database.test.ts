import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
    addSteamLink,
    addSteamLinkGuild,
    backupDatabase,
    backupFilePrefix,
    clearHeroData,
    clearNewsChannel,
    deleteGuildData,
    deleteSteamLink,
    deleteSteamLinkGuilds,
    getAllHeroes,
    getHeroById,
    getHeroByName,
    getHeroMatchups,
    getHeroSynergies,
    getNewsChannel,
    getNewsMode,
    getPingRole,
    getRandomHero,
    getSteamLink,
    getSteamLinkGuildIdsForUser,
    getSteamLinkGuildUserIds,
    getStoredGuildIds,
    hasSeenPosts,
    isPostSeen,
    markPostSeen,
    refreshHeroCache,
    runInTransaction,
    setNewsChannel,
    setNewsMode,
    setPingRole,
    upsertHero,
    upsertHeroMatchup,
    upsertHeroSynergy,
} from '../../src/db/database.js';
import { migrations } from '../../src/db/migrations/index.js';
import { parseBackupDate } from '../../src/utils/backupRetention.js';
import { heroRow as hero } from '../helpers/heroes.js';

const openBackup = (path: string): DatabaseSync => new DatabaseSync(path, { readOnly: true });

describe('news settings', () => {
    it('have no channel, the official mode and no ping role by default', () => {
        assert.equal(getNewsChannel('guild-new'), null);
        assert.equal(getNewsMode('guild-new'), 'official');
        assert.equal(getPingRole('guild-new'), null);
    });

    it('store and replace the news channel', () => {
        setNewsChannel('guild-1', 'channel-1');
        assert.equal(getNewsChannel('guild-1'), 'channel-1');
        setNewsChannel('guild-1', 'channel-2');
        assert.equal(getNewsChannel('guild-1'), 'channel-2');
    });

    it('keep the mode and ping role when the channel is cleared', () => {
        setNewsChannel('guild-2', 'channel-1');
        setNewsMode('guild-2', 'all');
        setPingRole('guild-2', 'role-1');

        clearNewsChannel('guild-2');
        assert.equal(getNewsChannel('guild-2'), null);
        assert.equal(getNewsMode('guild-2'), 'all');
        assert.equal(getPingRole('guild-2'), 'role-1');
    });

    it('clear the ping role', () => {
        setNewsChannel('guild-3', 'channel-1');
        setPingRole('guild-3', 'role-1');
        setPingRole('guild-3', null);
        assert.equal(getPingRole('guild-3'), null);
    });

    it('keep each server separate', () => {
        setNewsChannel('guild-4', 'channel-4');
        setNewsChannel('guild-5', 'channel-5');
        setNewsMode('guild-4', 'all');
        assert.equal(getNewsChannel('guild-5'), 'channel-5');
        assert.equal(getNewsMode('guild-5'), 'official');
    });
});

describe('seen posts', () => {
    it('are tracked per server', () => {
        markPostSeen('guild-a', 'steam-api', 'post-1');
        assert.equal(isPostSeen('guild-a', 'steam-api', 'post-1'), true);
        assert.equal(isPostSeen('guild-b', 'steam-api', 'post-1'), false);
        assert.equal(isPostSeen('guild-a', 'steam-api', 'post-2'), false);
    });

    it('are tracked per source, so the same ID from two sources is two posts', () => {
        markPostSeen('guild-d', 'steam-api', 'post-1');
        assert.equal(isPostSeen('guild-d', 'steam-rss', 'post-1'), false);

        markPostSeen('guild-d', 'steam-rss', 'post-1');
        assert.equal(isPostSeen('guild-d', 'steam-api', 'post-1'), true);
        assert.equal(isPostSeen('guild-d', 'steam-rss', 'post-1'), true);
    });

    it('can be checked for any post from a source', () => {
        assert.equal(hasSeenPosts('guild-e', 'steam-api'), false);

        markPostSeen('guild-e', 'steam-api', 'post-1');
        assert.equal(hasSeenPosts('guild-e', 'steam-api'), true);
        assert.equal(hasSeenPosts('guild-e', 'steam-rss'), false);
        assert.equal(hasSeenPosts('guild-f', 'steam-api'), false);
    });

    it('can be marked more than once', () => {
        markPostSeen('guild-c', 'steam-api', 'post-1');
        assert.doesNotThrow(() => markPostSeen('guild-c', 'steam-api', 'post-1'));
        assert.equal(isPostSeen('guild-c', 'steam-api', 'post-1'), true);
    });
});

describe('deleteGuildData', () => {
    it("deletes a server's settings and seen posts and keeps other servers'", () => {
        setNewsChannel('guild-removed', 'channel-1');
        setNewsMode('guild-removed', 'all');
        setPingRole('guild-removed', 'role-1');
        markPostSeen('guild-removed', 'steam-rss', 'post-1');
        markPostSeen('guild-removed', 'steam-api', 'post-2');
        setNewsChannel('guild-kept', 'channel-2');
        markPostSeen('guild-kept', 'steam-rss', 'post-1');

        deleteGuildData('guild-removed');

        assert.equal(getNewsChannel('guild-removed'), null);
        assert.equal(getNewsMode('guild-removed'), 'official');
        assert.equal(getPingRole('guild-removed'), null);
        assert.equal(hasSeenPosts('guild-removed', 'steam-rss'), false);
        assert.equal(hasSeenPosts('guild-removed', 'steam-api'), false);
        assert.equal(getNewsChannel('guild-kept'), 'channel-2');
        assert.equal(isPostSeen('guild-kept', 'steam-rss', 'post-1'), true);
    });

    it('keeps Steam links', () => {
        addSteamLink('user-delete-guild', 12345);
        setNewsChannel('guild-removed-2', 'channel-1');

        deleteGuildData('guild-removed-2');

        assert.equal(getSteamLink('user-delete-guild'), 12345);
    });

    it("deletes who is listed in the server and keeps the links and other servers' lists", () => {
        addSteamLink('listed-guild-user', 1);
        addSteamLinkGuild('listed-guild-user', 'guild-removed-3');
        addSteamLinkGuild('listed-guild-user', 'guild-kept-3');

        deleteGuildData('guild-removed-3');

        assert.deepEqual(getSteamLinkGuildUserIds('guild-removed-3'), []);
        assert.deepEqual(getSteamLinkGuildUserIds('guild-kept-3'), ['listed-guild-user']);
        assert.equal(getSteamLink('listed-guild-user'), 1);
    });
});

describe('getStoredGuildIds', () => {
    it('lists servers with settings or only seen posts, each once', () => {
        setNewsChannel('guild-stored-config', 'channel-1');
        markPostSeen('guild-stored-config', 'steam-rss', 'post-1');
        markPostSeen('guild-stored-seen-only', 'steam-rss', 'post-1');

        const ids = getStoredGuildIds();
        assert.equal(ids.filter((id) => id === 'guild-stored-config').length, 1);
        assert.ok(ids.includes('guild-stored-seen-only'));
    });

    it('no longer lists a server whose data was deleted', () => {
        setNewsChannel('guild-stored-deleted', 'channel-1');
        markPostSeen('guild-stored-deleted', 'steam-rss', 'post-1');

        deleteGuildData('guild-stored-deleted');

        assert.ok(!getStoredGuildIds().includes('guild-stored-deleted'));
    });

    it('lists servers that only have someone listed in /steam list-linked', () => {
        addSteamLink('listed-stored-user', 1);
        addSteamLinkGuild('listed-stored-user', 'guild-stored-listed-only');

        assert.ok(getStoredGuildIds().includes('guild-stored-listed-only'));
    });
});

describe('Steam links', () => {
    it('are empty for a user who has not linked', () => {
        assert.equal(getSteamLink('user-unlinked'), null);
    });

    it('store the linked account', () => {
        addSteamLink('user-1', 22202);
        assert.equal(getSteamLink('user-1'), 22202);
    });

    it('allow only one account per user', () => {
        addSteamLink('user-2', 1);
        assert.throws(() => addSteamLink('user-2', 2), /UNIQUE constraint failed/);
        assert.equal(getSteamLink('user-2'), 1);
    });

    it('allow the same account to be linked by several users', () => {
        addSteamLink('user-3', 999);
        assert.doesNotThrow(() => addSteamLink('user-4', 999));
    });

    it('report whether an unlink removed anything', () => {
        addSteamLink('user-5', 5);
        assert.equal(deleteSteamLink('user-5'), true);
        assert.equal(getSteamLink('user-5'), null);
        assert.equal(deleteSteamLink('user-5'), false);
    });
});

describe('Steam link servers', () => {
    it('list a linked user in a server once, however often they are added', () => {
        addSteamLink('listed-1', 1);
        assert.equal(addSteamLinkGuild('listed-1', 'guild-listed-1'), true);
        assert.equal(addSteamLinkGuild('listed-1', 'guild-listed-1'), false);

        assert.deepEqual(getSteamLinkGuildUserIds('guild-listed-1'), ['listed-1']);
    });

    it('ignore users without a link', () => {
        assert.equal(addSteamLinkGuild('listed-unlinked', 'guild-listed-2'), false);

        assert.deepEqual(getSteamLinkGuildUserIds('guild-listed-2'), []);
    });

    it('delete the given users from one server only', () => {
        addSteamLink('listed-2', 1);
        addSteamLink('listed-3', 1);
        addSteamLinkGuild('listed-2', 'guild-listed-3');
        addSteamLinkGuild('listed-3', 'guild-listed-3');
        addSteamLinkGuild('listed-2', 'guild-listed-4');

        deleteSteamLinkGuilds('guild-listed-3', ['listed-2']);

        assert.deepEqual(getSteamLinkGuildUserIds('guild-listed-3'), ['listed-3']);
        assert.deepEqual(getSteamLinkGuildUserIds('guild-listed-4'), ['listed-2']);
    });

    it('are deleted with the link', () => {
        addSteamLink('listed-4', 1);
        addSteamLinkGuild('listed-4', 'guild-listed-5');

        deleteSteamLink('listed-4');

        assert.deepEqual(getSteamLinkGuildUserIds('guild-listed-5'), []);
    });

    it('list the servers a user is listed in', () => {
        addSteamLink('listed-5', 1);
        addSteamLinkGuild('listed-5', 'guild-listed-6');
        addSteamLinkGuild('listed-5', 'guild-listed-7');

        assert.deepEqual(getSteamLinkGuildIdsForUser('listed-5').sort(), [
            'guild-listed-6',
            'guild-listed-7',
        ]);
    });
});

describe('hero data', () => {
    beforeEach(() => {
        clearHeroData();
        refreshHeroCache();
    });

    it('is served from the cache, which only changes on refresh', () => {
        upsertHero(hero(1, 'Infernus'));
        assert.deepEqual(getAllHeroes(), []);

        refreshHeroCache();
        assert.equal(getAllHeroes().length, 1);
    });

    it('lists heroes by name', () => {
        upsertHero(hero(1, 'Seven'));
        upsertHero(hero(2, 'Abrams'));
        upsertHero(hero(3, 'Lash'));
        refreshHeroCache();
        assert.deepEqual(
            getAllHeroes().map(({ name }) => name),
            ['Abrams', 'Lash', 'Seven'],
        );
    });

    it('looks heroes up by ID and by name regardless of case', () => {
        upsertHero(hero(7, 'Grey Talon'));
        refreshHeroCache();
        assert.equal(getHeroById(7)?.name, 'Grey Talon');
        assert.equal(getHeroByName('grey talon')?.id, 7);
        assert.equal(getHeroByName('GREY TALON')?.id, 7);
        assert.equal(getHeroById(8), undefined);
        assert.equal(getHeroByName('Grey'), undefined);
    });

    it('updates an existing hero instead of adding a second one', () => {
        upsertHero(hero(1, 'Infernus', { win_rate: 0.5 }));
        upsertHero(hero(1, 'Infernus', { win_rate: 0.55, hero_type: null }));
        refreshHeroCache();
        assert.equal(getAllHeroes().length, 1);
        assert.equal(getHeroById(1)?.win_rate, 0.55);
        assert.equal(getHeroById(1)?.hero_type, null);
    });

    it('groups matchups and synergies by hero, best win rate first', () => {
        upsertHero(hero(1, 'Infernus'));
        upsertHeroMatchup(1, 2, 0.45, 500);
        upsertHeroMatchup(1, 3, 0.6, 400);
        upsertHeroMatchup(2, 1, 0.55, 500);
        upsertHeroSynergy(1, 3, 0.52, 300);
        upsertHeroSynergy(1, 2, 0.58, 200);
        upsertHeroMatchup(1, 2, 0.47, 600); // replaces the first 1 vs 2 row
        refreshHeroCache();

        assert.deepEqual(
            getHeroMatchups(1).map((row) => ({ ...row })),
            [
                { hero_id: 1, enemy_id: 3, win_rate: 0.6, matches: 400 },
                { hero_id: 1, enemy_id: 2, win_rate: 0.47, matches: 600 },
            ],
        );
        assert.deepEqual(
            getHeroSynergies(1).map(({ ally_id }) => ally_id),
            [2, 3],
        );
        assert.equal(getHeroMatchups(2).length, 1);
        assert.deepEqual(getHeroMatchups(99), []);
        assert.deepEqual(getHeroSynergies(99), []);
    });

    it('clears heroes, matchups and synergies together', () => {
        upsertHero(hero(1, 'Infernus'));
        upsertHeroMatchup(1, 2, 0.5, 100);
        upsertHeroSynergy(1, 2, 0.5, 100);
        clearHeroData();
        refreshHeroCache();
        assert.deepEqual(getAllHeroes(), []);
        assert.deepEqual(getHeroMatchups(1), []);
        assert.deepEqual(getHeroSynergies(1), []);
    });

    it('picks a random hero, or none when there are no heroes', (t) => {
        assert.equal(getRandomHero(), undefined);

        upsertHero(hero(1, 'Abrams'));
        upsertHero(hero(2, 'Bebop'));
        refreshHeroCache();
        t.mock.method(Math, 'random', () => 0.99);
        assert.equal(getRandomHero()?.name, 'Bebop');
        t.mock.method(Math, 'random', () => 0);
        assert.equal(getRandomHero()?.name, 'Abrams');
    });
});

describe('runInTransaction', () => {
    beforeEach(() => {
        clearHeroData();
        refreshHeroCache();
    });

    it('commits and returns the result', () => {
        const result = runInTransaction(() => {
            upsertHero(hero(1, 'Infernus'));
            return 'done';
        });
        refreshHeroCache();
        assert.equal(result, 'done');
        assert.equal(getAllHeroes().length, 1);
    });

    it('rolls everything back when the function throws', () => {
        upsertHero(hero(1, 'Infernus'));
        assert.throws(
            () =>
                runInTransaction(() => {
                    clearHeroData();
                    upsertHero(hero(2, 'Seven'));
                    throw new Error('refresh failed');
                }),
            /refresh failed/,
        );
        refreshHeroCache();
        assert.deepEqual(
            getAllHeroes().map(({ name }) => name),
            ['Infernus'],
        );
    });
});

describe('backupDatabase', () => {
    it('writes a copy without the daily-rebuilt tables', (t) => {
        const dir = mkdtempSync(join(tmpdir(), 'possydeadlock-'));
        t.after(() => rmSync(dir, { recursive: true, force: true }));

        clearHeroData();
        upsertHero(hero(1, 'Infernus'));
        upsertHeroMatchup(1, 2, 0.5, 100);
        upsertHeroSynergy(1, 2, 0.5, 100);
        addSteamLink('user-backup', 42);
        setNewsChannel('guild-backup', 'channel-1');
        markPostSeen('guild-backup', 'steam-api', 'post-1');

        const backupPath = backupDatabase(join(dir, 'automatic'));
        const filename = readdirSync(join(dir, 'automatic'))[0] ?? '';
        assert.equal(backupPath, join(dir, 'automatic', filename));
        assert.ok(filename.startsWith(backupFilePrefix));
        assert.ok(parseBackupDate(filename));

        const backup = openBackup(backupPath);
        t.after(() => backup.close());
        const count = (table: string): number =>
            (backup.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;

        assert.equal(count('heroes'), 0);
        assert.equal(count('hero_matchups'), 0);
        assert.equal(count('hero_synergies'), 0);
        assert.ok(count('steam_links') > 0);
        assert.ok(count('config') > 0);
        assert.ok(count('seen_posts') > 0);
        assert.equal(
            (backup.prepare('PRAGMA user_version').get() as { user_version: number }).user_version,
            migrations.length,
        );

        // The live database is left as it was.
        refreshHeroCache();
        assert.equal(getAllHeroes().length, 1);
        assert.equal(getSteamLink('user-backup'), 42);
        assert.equal(getNewsChannel('guild-backup'), 'channel-1');
        assert.equal(isPostSeen('guild-backup', 'steam-api', 'post-1'), true);
    });
});
