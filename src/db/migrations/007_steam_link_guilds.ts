export const sql = `
  CREATE TABLE steam_link_guilds (
    discord_user_id TEXT NOT NULL,
    guild_id TEXT NOT NULL,
    PRIMARY KEY (discord_user_id, guild_id)
  );

  CREATE INDEX steam_link_guilds_guild_id ON steam_link_guilds (guild_id);
`;
