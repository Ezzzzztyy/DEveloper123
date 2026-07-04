const { Events } = require('discord.js');
const { sendWelcomeCard } = require('../utils/welcomeSender');
const logger = require('../utils/logger');

module.exports = {
  name: Events.GuildMemberAdd,
  once: false,

  async execute(member) {
    // Игнорируем ботов, чтобы не засорять канал приветствий (опционально, но профессионально).
    if (member.user.bot) return;

    try {
      const result = await sendWelcomeCard(member.guild, member);

      if (result.sent) {
        logger.info(`Приветствие отправлено для ${member.user.tag} на сервере ${member.guild.id}`);
      } else if (result.reason !== 'NOT_CONFIGURED') {
        logger.warn(
          `Приветствие не отправлено для ${member.user.tag} на сервере ${member.guild.id}. Причина: ${result.reason}`
        );
      }
    } catch (err) {
      logger.error(`Необработанная ошибка в guildMemberAdd для сервера ${member.guild.id}:`, err);
    }
  },
};
