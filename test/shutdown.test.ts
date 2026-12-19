import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { exitOnCrash } from '../src/shutdown.js';
import { captureConsole } from './helpers/console.js';

describe('exitOnCrash', () => {
    it('logs the error with its stack and exits with 1', (t) => {
        const output = captureConsole(t);
        const exit = t.mock.method(process, 'exit', () => undefined as never);
        const error = new Error('database is locked');

        exitOnCrash('Uncaught exception')(error);
        assert.match(output.error[0] ?? '', /\[ERROR\] Uncaught exception, exiting$/);
        assert.equal(output.error[1], `  → ${error.stack}`);
        assert.deepEqual(
            exit.mock.calls.map((call) => call.arguments),
            [[1]],
        );
    });

    it('logs rejection reasons that are not Errors', (t) => {
        const output = captureConsole(t);
        const exit = t.mock.method(process, 'exit', () => undefined as never);

        exitOnCrash('Unhandled promise rejection')('timed out');
        assert.match(output.error[0] ?? '', /\[ERROR\] Unhandled promise rejection, exiting$/);
        assert.equal(output.error[1], '  → timed out');
        assert.deepEqual(
            exit.mock.calls.map((call) => call.arguments),
            [[1]],
        );
    });
});
