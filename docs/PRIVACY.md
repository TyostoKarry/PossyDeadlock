# Privacy Policy

Last updated: 27 December 2026

This policy covers the PossyDeadlock Discord bot run by Samu Ritala (TyostoKarry), called "I" below. It says what data the bot collects, why, how long it's kept, and how to delete it. For questions or requests, email [tyostokarry.help@gmail.com](mailto:tyostokarry.help@gmail.com).

The bot's code is open source, so other people can run their own copies of it. This policy doesn't cover those, and I can't see or delete their data. Whoever runs a copy is responsible for its data and needs their own privacy policy, with their own name and contact.

## In short

- The bot stores your Discord user ID only if you link your Steam account with `/steam link`. `/steam unlink` deletes the link, also in a DM with the bot.
- The bot doesn't read messages and doesn't store member lists.
- Your data isn't sold, used for advertising or used to profile you.

## What the bot stores

| Data | Why | Kept until |
|---|---|---|
| **Your Steam link:** your Discord user ID, Steam account ID and when you linked | To know which Steam account is yours | You run `/steam unlink` |
| **Where you're listed:** your Discord user ID and the ID of each server where you ran `/steam link` | To list you in that server's `/steam list-linked` | You run `/steam unlink`, or the bot is removed from the server. If you leave the server, it's deleted the next time someone runs `/steam list-linked` there or you run it in a DM |
| **A server's news settings:** server ID, news channel ID, ping role ID and news mode | To post news where the server wants it | The bot is removed from the server. The channel and ping role can also be cleared or changed at any time |
| **Posts a server has seen:** server ID and the IDs of news posts | To not post the same news twice | About 30 days, or longer while the post is still in Steam's news feed. Deleted if the bot is removed from the server |
| **Logs:** your Discord username, the command you used and when, the server's ID or that it was a DM, and details such as the hero, channel or role you chose. Error logs can also contain Discord IDs | To find and fix problems, and to notice abuse | About 30 days |
| **Backups:** copies of everything above except the logs | To recover if the database is lost or damaged | Up to about 2 months |

Your Steam account ID isn't written to the logs.

If the bot is removed from a server while it's offline, that server's data is deleted when the bot starts again.

## What others can see

Members of a server where you ran `/steam link` can see in `/steam list-linked` that you've linked a Steam account. The bot doesn't show them which one. Replies to `/steam` commands are only visible to you.

## What the bot doesn't collect

The bot doesn't read or store messages, and it doesn't store lists of a server's members. To show `/steam list-linked`, it asks Discord whether the people who linked there are still members of the server.

## Who else handles the data

- **Discord** delivers your commands and the bot's replies. Its own [privacy policy](https://discord.com/privacy) applies to that.
- **Oracle Cloud** hosts the bot in Stockholm, Sweden. The database, logs and backups are on its servers, on disks that are encrypted.

The bot also downloads news from Steam, preview images from the news articles' websites, and hero data from [deadlock-api.com](https://deadlock-api.com). It doesn't send them any data about you or your server.

If you email me, I use your address and message only to help you, and keep them no longer than I need to. My email is provided by Google (Gmail).

I don't share your data with anyone else, unless the law requires it.

## Deleting your data

- **Your Steam link:** run `/steam unlink` in any server with the bot or in a DM with it. This deletes the link and removes you from every server's list right away. If you no longer share a server with the bot, add it to your own Discord account first, or email me.
- **A server's data:** remove the bot from the server. Removing it doesn't delete members' Steam links, since those belong to the members. To clear only the ping role or the news channel, run `/news set-ping-role` or `/news set-channel` without choosing one. Clear the ping role first, since it can only be changed while a news channel is set. The server's ID, news mode and seen posts are kept until the bot is removed.
- **Logs and backups** are deleted automatically after the times above. Until then, a deleted link can still be in a backup. Backups are only used to recover the database. If one is restored, a link you deleted after it was made can come back; `/steam show` tells you, and `/steam unlink` deletes it again.

For anything you can't delete yourself, email me at the address below and include your Discord username or user ID. I may ask you to confirm that the account is yours.

## Your rights

`/steam show` shows the Steam account you've linked, and running `/steam list-linked` in a DM shows the servers where you're listed. To change your linked account, unlink it and link the right one.

Under the EU's General Data Protection Regulation (GDPR), you can also ask me for a copy of your data, to correct or delete it, or to limit how it's used, and you can object to its use. You can complain to your country's data protection authority.

The legal basis for your Steam link and server listings is your consent, which you give with `/steam link` and can withdraw at any time with `/steam unlink`. For server settings, logs and backups, it's my legitimate interest in running the bot and keeping it working and secure.

If someone gets unauthorized access to your data, I'll tell the people affected and Discord as the law and Discord's terms require.

## Changes

If this policy changes, the date at the top changes too. Every earlier version is in the [file's history on GitHub](https://github.com/TyostoKarry/PossyDeadlock/commits/main/docs/PRIVACY.md).

## Contact

Samu Ritala (TyostoKarry), [tyostokarry.help@gmail.com](mailto:tyostokarry.help@gmail.com)

Please don't use GitHub issues for anything about personal data, since they're public. They're for bugs and ideas.
