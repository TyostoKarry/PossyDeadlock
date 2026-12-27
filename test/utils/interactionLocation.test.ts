import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { logPrefix, getInteractionLocation } from '../../src/utils/interactionLocation.js';
import { chatInput } from '../helpers/interactions.js';

describe('getInteractionLocation', () => {
    it('is a server-with-bot when the bot is in it', () => {
        assert.equal(getInteractionLocation(chatInput().interaction), 'server-with-bot');
    });

    it('is a server-without-bot in a server that has not added the bot', () => {
        assert.equal(
            getInteractionLocation(
                chatInput({ interactionLocation: 'server-without-bot' }).interaction,
            ),
            'server-without-bot',
        );
    });

    it('is a DM without a server', () => {
        assert.equal(
            getInteractionLocation(chatInput({ interactionLocation: 'dm' }).interaction),
            'dm',
        );
    });
});

describe('logPrefix', () => {
    it('shows the server ID in a server with the bot', () => {
        assert.equal(logPrefix(chatInput({ guildId: 'guild-7' }).interaction), '[guild-7]');
    });

    it('marks a server that has not added the bot', () => {
        assert.equal(
            logPrefix(
                chatInput({ interactionLocation: 'server-without-bot', guildId: 'guild-7' })
                    .interaction,
            ),
            '[guild-7, not added]',
        );
    });

    it('shows DM in a DM', () => {
        assert.equal(logPrefix(chatInput({ interactionLocation: 'dm' }).interaction), '[DM]');
    });
});
