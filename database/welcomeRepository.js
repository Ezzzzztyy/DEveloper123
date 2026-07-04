const db = require('./db');

const upsertStmt = db.prepare(`
  INSERT INTO welcome_settings (guild_id, channel_id, enabled, created_at, updated_at)
  VALUES (@guild_id, @channel_id, 1, @now, @now)
  ON CONFLICT(guild_id) DO UPDATE SET
    channel_id = excluded.channel_id,
    enabled = 1,
    updated_at = excluded.updated_at
`);

const getStmt = db.prepare(`
  SELECT guild_id, channel_id, enabled, created_at, updated_at
  FROM welcome_settings
  WHERE guild_id = ?
`);

const deleteStmt = db.prepare(`
  DELETE FROM welcome_settings WHERE guild_id = ?
`);

const disableStmt = db.prepare(`
  UPDATE welcome_settings SET enabled = 0, updated_at = ? WHERE guild_id = ?
`);

const getAllEnabledStmt = db.prepare(`
  SELECT guild_id, channel_id, enabled FROM welcome_settings WHERE enabled = 1
`);

/**
 * Устанавливает (или обновляет) канал приветствий для сервера.
 */
function setWelcomeChannel(guildId, channelId) {
  const now = Date.now();
  upsertStmt.run({ guild_id: guildId, channel_id: channelId, now });
  return getStmt.get(guildId);
}

/**
 * Возвращает настройки приветствий для сервера, либо null.
 */
function getWelcomeSettings(guildId) {
  return getStmt.get(guildId) || null;
}

/**
 * Полностью удаляет настройки приветствий для сервера.
 */
function removeWelcomeSettings(guildId) {
  const result = deleteStmt.run(guildId);
  return result.changes > 0;
}

/**
 * Отключает приветствия, не удаляя запись (сохраняет ранее выбранный канал).
 */
function disableWelcome(guildId) {
  const result = disableStmt.run(Date.now(), guildId);
  return result.changes > 0;
}

function getAllEnabledGuilds() {
  return getAllEnabledStmt.all();
}

module.exports = {
  setWelcomeChannel,
  getWelcomeSettings,
  removeWelcomeSettings,
  disableWelcome,
  getAllEnabledGuilds,
};
