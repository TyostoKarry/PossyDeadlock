const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { parseEnv } = require('node:util');

// Reads PM2_APP_NAME from .env, so several instances can run on one machine under different
// names. Only that value is read; the bot loads its own settings with --env-file.
const readEnv = () => {
  try {
    return parseEnv(readFileSync(join(__dirname, '.env'), 'utf-8'));
  } catch {
    return {};
  }
};

const appName = readEnv().PM2_APP_NAME;
if (!appName) {
  throw new Error(
        'PM2_APP_NAME is missing from .env. Set it to the pm2 process name for this bot, e.g. PM2_APP_NAME=possydeadlock.',
  );
}

// One file for output and errors. pm2-logrotate keeps a number of files, not days, and skips
// empty ones, so an error log of its own would keep lines for far longer than 30 days.
const logFile = join(__dirname, 'logs', `${appName}.log`);

module.exports = {
  apps: [{
    name: appName,
    cwd: __dirname,
    script: 'dist/index.js',
    node_args: '--env-file=.env',
    out_file: logFile,
    error_file: logFile,
  }]
}
