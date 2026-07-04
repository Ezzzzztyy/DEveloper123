require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { REST, Routes } = require('discord.js');
const logger = require('../utils/logger');

/**
 * Собирает JSON-описания всех slash-команд из папки /commands.
 */
function collectCommandData() {
  const commandsPath = path.join(__dirname, '..', 'commands');
  const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.js'));

  const commands = [];
  for (const file of commandFiles) {
    const command = require(path.join(commandsPath, file));
    if (command?.data) {
      commands.push(command.data.toJSON());
    }
  }
  return commands;
}

/**
 * Регистрирует slash-команды в Discord API.
 * Если задан GUILD_ID - регистрирует их мгновенно только для этого сервера (удобно для разработки).
 * Иначе регистрирует команды глобально (обновление может занять до 1 часа).
 */
async function deployCommands({ token, clientId, guildId } = {}) {
  const finalToken = token || process.env.TOKEN;
  const finalClientId = clientId || process.env.CLIENT_ID;
  const finalGuildId = guildId || process.env.GUILD_ID;

  if (!finalToken || !finalClientId) {
    throw new Error('TOKEN и CLIENT_ID обязательны для регистрации slash-команд. Проверьте .env файл.');
  }

  const commands = collectCommandData();
  const rest = new REST({ version: '10' }).setToken(finalToken);

  try {
    if (finalGuildId) {
      const data = await rest.put(Routes.applicationGuildCommands(finalClientId, finalGuildId), {
        body: commands,
      });
      logger.info(`Зарегистрировано ${data.length} slash-команд для сервера ${finalGuildId}.`);
    } else {
      const data = await rest.put(Routes.applicationCommands(finalClientId), { body: commands });
      logger.info(`Зарегистрировано ${data.length} глобальных slash-команд (обновление может занять до 1 часа).`);
    }
  } catch (err) {
    logger.error('Ошибка при регистрации slash-команд:', err);
    throw err;
  }
}

// Позволяет запускать файл напрямую: node handlers/deployCommands.js
if (require.main === module) {
  deployCommands()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { deployCommands, collectCommandData };
