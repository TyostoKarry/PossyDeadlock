import { describe, it } from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { logger } from '../../src/utils/logger.js';
import { captureConsole } from '../helpers/console.js';

const NOW = Date.parse('2026-11-01T12:00:00.000Z');

const captureLogs = (t: TestContext): ReturnType<typeof captureConsole> => {
    t.mock.timers.enable({ apis: ['Date'], now: NOW });
    return captureConsole(t);
};

describe('logger', () => {
    it('prints info to stdout with a timestamp and level', (t) => {
        const output = captureLogs(t);
        logger.info('Bot started');
        assert.deepEqual(output.log, ['[2026-11-01T12:00:00.000Z] [INFO] Bot started']);
        assert.deepEqual(output.error, []);
    });

    it('prints warnings to stderr', (t) => {
        const output = captureLogs(t);
        logger.warn('API returned an empty list');
        assert.deepEqual(output.warn, [
            '[2026-11-01T12:00:00.000Z] [WARN] API returned an empty list',
        ]);
        assert.deepEqual(output.log, []);
    });

    it('prints errors with their stack trace on the next line', (t) => {
        const output = captureLogs(t);
        const error = new Error('deadlock-api 503');
        logger.error('Hero poller failed', error);
        assert.deepEqual(output.error, [
            '[2026-11-01T12:00:00.000Z] [ERROR] Hero poller failed',
            `  → ${error.stack}`,
        ]);
        assert.match(output.error[1] ?? '', /^ {2}→ Error: deadlock-api 503\n\s+at /);
    });

    it('prints the message of an error without a stack', (t) => {
        const output = captureLogs(t);
        const error = new Error('deadlock-api 503');
        delete error.stack;
        logger.error('Hero poller failed', error);
        assert.deepEqual(output.error, [
            '[2026-11-01T12:00:00.000Z] [ERROR] Hero poller failed',
            '  → deadlock-api 503',
        ]);
    });

    it('prints values that are not Errors as text', (t) => {
        const output = captureLogs(t);
        logger.error('Something failed', 'not an Error');
        logger.error('Something else failed', 503);
        assert.deepEqual(output.error, [
            '[2026-11-01T12:00:00.000Z] [ERROR] Something failed',
            '  → not an Error',
            '[2026-11-01T12:00:00.000Z] [ERROR] Something else failed',
            '  → 503',
        ]);
    });

    it('prints only the message when no error is given', (t) => {
        const output = captureLogs(t);
        logger.error('Something failed');
        assert.deepEqual(output.error, ['[2026-11-01T12:00:00.000Z] [ERROR] Something failed']);
    });
});
