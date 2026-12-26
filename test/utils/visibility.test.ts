import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MessageFlags, SlashCommandSubcommandBuilder } from 'discord.js';
import type { ChatInputCommandInteraction } from 'discord.js';
import {
    addVisibilityOption,
    getPrivateReplyFlags,
    getPublicReplyUnavailableNote,
    getVisibilityFlags,
} from '../../src/utils/visibility.js';
import type { InteractionLocation } from '../../src/utils/interactionLocation.js';
import { chatInput } from '../helpers/interactions.js';

const interactionWithVisibility = (
    visibility: string | null,
    interactionLocation?: InteractionLocation,
): ChatInputCommandInteraction =>
    chatInput({ strings: visibility ? { visibility } : {}, interactionLocation }).interaction;

describe('addVisibilityOption', () => {
    it('adds an optional visibility choice of Private or Public', () => {
        const subcommand = addVisibilityOption(
            new SlashCommandSubcommandBuilder().setName('test').setDescription('Test'),
        ).toJSON();
        const option = subcommand.options?.find((o) => o.name === 'visibility');

        assert.ok(option);
        assert.equal(option.required, false);
        const choices = 'choices' in option ? (option.choices ?? []) : [];
        assert.deepEqual(
            choices.map(({ name, value }) => ({ name, value })),
            [
                { name: 'Private', value: 'private' },
                { name: 'Public', value: 'public' },
            ],
        );
    });
});

describe('getVisibilityFlags', () => {
    it('follows the option in a server with the bot, private by default', () => {
        assert.equal(getVisibilityFlags(interactionWithVisibility('public')), undefined);
        assert.equal(
            getVisibilityFlags(interactionWithVisibility('private')),
            MessageFlags.Ephemeral,
        );
        assert.equal(getVisibilityFlags(interactionWithVisibility(null)), MessageFlags.Ephemeral);
    });

    it('is always private in a server without the bot', () => {
        for (const visibility of ['public', 'private', null]) {
            assert.equal(
                getVisibilityFlags(interactionWithVisibility(visibility, 'server-without-bot')),
                MessageFlags.Ephemeral,
            );
        }
    });

    it('is a normal message in a DM, whatever the option', () => {
        for (const visibility of ['public', 'private', null]) {
            assert.equal(
                getVisibilityFlags(interactionWithVisibility(visibility, 'dm')),
                undefined,
            );
        }
    });
});

describe('getPrivateReplyFlags', () => {
    it('is private in servers and a normal message in a DM', () => {
        assert.equal(getPrivateReplyFlags(interactionWithVisibility(null)), MessageFlags.Ephemeral);
        assert.equal(
            getPrivateReplyFlags(interactionWithVisibility(null, 'server-without-bot')),
            MessageFlags.Ephemeral,
        );
        assert.equal(getPrivateReplyFlags(interactionWithVisibility(null, 'dm')), undefined);
    });
});

describe('getPublicReplyUnavailableNote', () => {
    it('explains the private reply when Public is picked in a server without the bot', () => {
        assert.deepEqual(
            getPublicReplyUnavailableNote(
                interactionWithVisibility('public', 'server-without-bot'),
            ),
            { content: '-# Public replies only work in servers that have added PossyDeadlock.' },
        );
    });

    it('adds nothing everywhere else', () => {
        for (const [visibility, location] of [
            [null, 'server-without-bot'],
            ['private', 'server-without-bot'],
            ['public', 'server-with-bot'],
            ['public', 'dm'],
        ] as const) {
            assert.deepEqual(
                getPublicReplyUnavailableNote(interactionWithVisibility(visibility, location)),
                {},
            );
        }
    });
});
