const { Events, ActivityType } = require('discord.js');
const { deployCommands } = require('../handlers/deployCommands');
const logger = require('../utils/logger');

module.exports = {
  name: Events.ClientReady,
  once: true,

  async execute(client) {
    logger.info(`Бот запущен как ${client.user.tag} (${client.user.id})`);
    logger.info(`Активен на ${client.guilds.cache.size} сервере(ах).`);

    client.user.setPresence({
      activities: [{ name: 'за новыми участниками 👀', type: ActivityType.Watching }],
      status: 'online',
    });

    // Автоматическая регистрация slash-команд при каждом запуске бота.
    try {
      await deployCommands({
        token: client.token,
        clientId: client.user.id,
        guildId: process.env.GUILD_ID,
      });
    } catch (err) {
      logger.error('Не удалось автоматически зарегистрировать slash-команды при запуске:', err);
    }
  },
};
