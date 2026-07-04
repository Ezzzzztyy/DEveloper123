const { Events, MessageFlags } = require('discord.js');
const { errorEmbed } = require('../utils/embeds');
const logger = require('../utils/logger');

module.exports = {
  name: Events.InteractionCreate,
  once: false,

  async execute(interaction) {
    if (!interaction.isChatInputCommand()) return;

    const command = interaction.client.commands.get(interaction.commandName);

    if (!command) {
      logger.warn(`Получена неизвестная команда: /${interaction.commandName}`);
      return;
    }

    // Команды управления приветствиями требуют выполнения внутри сервера.
    if (!interaction.guild) {
      await interaction.reply({
        embeds: [errorEmbed('Недоступно', 'Эта команда доступна только внутри сервера.')],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    try {
      await command.execute(interaction);
    } catch (err) {
      logger.error(`Ошибка при выполнении команды /${interaction.commandName}:`, err);

      const payload = {
        embeds: [errorEmbed('Произошла ошибка', 'Что-то пошло не так при выполнении этой команды. Попробуйте позже.')],
      };

      try {
        if (interaction.deferred || interaction.replied) {
          await interaction.editReply(payload);
        } else {
          await interaction.reply({ ...payload, flags: MessageFlags.Ephemeral });
        }
      } catch (replyErr) {
        logger.error('Не удалось отправить сообщение об ошибке пользователю:', replyErr);
      }
    }
  },
};
