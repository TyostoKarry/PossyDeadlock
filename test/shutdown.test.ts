import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import cron from 'node-cron';
import type { Client } from 'discord.js';
import { getNewsChannel } from '../src/db/database.js';
import { exitOnCrash, shutdown } from '../src/shutdown.js';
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

// Whether the database still answers queries.
const databaseState = (): string => {
    try {
        getNewsChannel('guild-1');
        return 'open';
    } catch {
        return 'closed';
    }
};

describe('shutdown', () => {
    it('stops the jobs, destroys the client and closes the database, then exits with 0', async (t) => {
        const output = captureConsole(t);
        const steps: string[] = [];
        t.mock.method(cron, 'shutdown', async () => {
            steps.push(`stop jobs, database ${databaseState()}`);
        });
        const client = {
            destroy: async () => {
                steps.push(`destroy client, database ${databaseState()}`);
            },
        } as unknown as Client;
        t.mock.method(process, 'exit', (code?: number | string | null): never => {
            steps.push(`exit ${String(code)}, database ${databaseState()}`);
            return undefined as never;
        });

        await shutdown(client, 'SIGTERM');
        assert.deepEqual(steps, [
            'stop jobs, database open',
            'destroy client, database open',
            'exit 0, database closed',
        ]);
        assert.match(output.log[0] ?? '', /Received SIGTERM, shutting down gracefully/);
    });
});
