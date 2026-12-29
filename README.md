# PossyDeadlock

A Discord bot that automatically posts Deadlock news and patch notes to your server, and provides Deadlock hero stats lookup commands.

## Features

- Official news and patch notes within minutes, from Steam's RSS feed checked every 2 minutes
- Third-party articles from the Steam News API, checked every 15 minutes
- Official only or all news modes
- Full patch notes thread for official Valve posts
- Post to a text or announcement channel; posts in announcement channels are published to following servers
- Role ping on new posts
- Simple slash command configuration
- Hero stats, matchups/synergies, and a sortable hero list, backed by a daily-refreshed database from deadlock-api.com
- Link your Steam account to your Discord account
- Add the bot to your own account to use `/heroes`, `/steam` and `/help` in DMs and in any server

## Commands

### `/help [topic]`

Available to everyone. Replies are only visible to you.

| Command | Description |
|---|---|
| `/help` | Show general info, data sources, a list of command groups, and a link for adding the bot. |
| `/help topic:Deadlock API` | Show info about deadlock-api.com and how it's used. |
| `/help topic:Heroes` | Show a quick reference for `/heroes` commands. |
| `/help topic:News` | Show a quick reference for `/news` commands. |
| `/help topic:Steam` | Show a quick reference for `/steam` commands. |
| `/help topic:Privacy` | Show what the bot stores and how to delete it. |

Includes a dropdown to switch between topics without re-running the command.

### `/news`

Requires **Manage Server** permission. Only in servers that have added the bot.

| Command | Description |
|---|---|
| `/news set-channel [channel]` | Set the channel for news posts. Leave empty to disable. |
| `/news set-mode <mode>` | `official` (default) or `all` news mode. |
| `/news set-ping-role [role]` | Set a role to ping on new posts. Leave empty to clear. |
| `/news config` | Show current configuration. |
| `/news last-post [visibility]` | Show the most recent news post. |

### `/heroes`

Available to everyone.

| Command | Description |
|---|---|
| `/heroes stats <hero> [visibility]` | Show base stats and performance for a hero. |
| `/heroes matchup <hero> [visibility]` | Show best/worst synergies and counters for a hero. |
| `/heroes list [sort] [visibility]` | List all heroes, sortable by name, win rate, or pick rate, with pagination. |
| `/heroes random [visibility]` | Show a random hero, with a re-roll button. |

### `/steam`

Available to everyone. Replies are only visible to you.

| Command | Description |
|---|---|
| `/steam link <steam>` | Link your Steam account by account ID, SteamID64, or profile link. |
| `/steam unlink` | Remove your linked Steam account. |
| `/steam show` | Show your linked Steam account. |
| `/steam list-linked` | List members of this server who have used `/steam link` here. In DMs, list the servers you're listed in. |

Commands with a `[visibility]` option reply privately by default. Add `visibility:Public` to post the reply in the channel for everyone.

Added to your account, `/heroes`, `/steam` and `/help` work in DMs with the bot and in servers that haven't added it, where replies are always private.

See [docs/COMMANDS.md](docs/COMMANDS.md) for full details and examples.

## Running the Bot

Each [release](https://github.com/TyostoKarry/PossyDeadlock/releases) comes with a ready-to-run bundle: the built bot and its production dependencies in one tarball. Download it, add a `.env` and start it with pm2, with no git checkout or build step. Updates are one command, `./scripts/update.sh vX.Y.Z`. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Documentation

- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — local dev setup and project structure
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — production deployment from a release bundle with pm2, updating and rolling back
- [docs/COMMANDS.md](docs/COMMANDS.md) — command reference
- [docs/CHANGELOG.md](docs/CHANGELOG.md) — version history
- [docs/UPGRADING.md](docs/UPGRADING.md) — what to do when upgrading to each release
- [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) — workflow for issues, branches, commits, and PRs
- [docs/RELEASING.md](docs/RELEASING.md) — how to cut and deploy a release

## Privacy and Terms

These cover the bot run by TyostoKarry. If you run your own copy, you need your own privacy policy and terms, with your own name and contact.

The bot stores your Discord user ID only if you link your Steam account, and `/steam unlink` deletes it. See the [Privacy Policy](docs/PRIVACY.md) for everything it stores and how to delete it, and the [Terms of Service](docs/TERMS.md) for using it.
