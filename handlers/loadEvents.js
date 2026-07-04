const fs = require('node:fs');
const path = require('node:path');
const logger = require('../utils/logger');

/**
 * Загружает все обработчики событий из папки /events и привязывает их к клиенту.
 */
function loadEvents(client) {
  const eventsPath = path.join(__dirname, '..', 'events');
  const eventFiles = fs.readdirSync(eventsPath).filter((file) => file.endsWith('.js'));

  for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    delete require.cache[require.resolve(filePath)];
    const event = require(filePath);

    if (!event?.name || !event?.execute) {
      logger.warn(`Событие в файле ${file} пропущено: отсутствует "name" или "execute".`);
      continue;
    }

    if (event.once) {
      client.once(event.name, (...args) => event.execute(...args, client));
    } else {
      client.on(event.name, (...args) => event.execute(...args, client));
    }

    logger.info(`Событие загружено: ${event.name}`);
  }
}

module.exports = { loadEvents };
