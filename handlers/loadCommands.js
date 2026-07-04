const fs = require('node:fs');
const path = require('node:path');
const logger = require('../utils/logger');

/**
 * Загружает все команды из папки /commands в client.commands (Collection).
 */
function loadCommands(client) {
  const commandsPath = path.join(__dirname, '..', 'commands');
  const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.js'));

  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    delete require.cache[require.resolve(filePath)];
    const command = require(filePath);

    if (!command?.data || !command?.execute) {
      logger.warn(`Команда в файле ${file} пропущена: отсутствует "data" или "execute".`);
      continue;
    }

    client.commands.set(command.data.name, command);
    logger.info(`Команда загружена: /${command.data.name}`);
  }

  return client.commands;
}

module.exports = { loadCommands };
