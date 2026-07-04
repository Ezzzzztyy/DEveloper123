const { SlashCommandBuilder, ChannelType, PermissionFlagsBits } = require('discord.js');
const welcomeRepository = require('../database/welcomeRepository');
const { validateWelcomeChannel } = require('../utils/welcomeSender');
const { successEmbed, errorEmbed } = require('../utils/embeds');
const logger = require('../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setwelcome')
    .setDescription('Настроить канал для приветственных сообщений')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((option) =>
      option
        .setName('channel')
        .setDescription('Канал, куда будут отправляться приветствия')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(true)
    ),

  async execute(interaction) {
    const channel = interaction.options.getChannel('channel', true);

    const validation = validateWelcomeChannel(interaction.guild, channel.id);

    if (!validation.ok) {
      const messages = {
        CHANNEL_NOT_FOUND: 'Указанный канал не найден.',
        CHANNEL_NOT_TEXT: 'Канал приветствий должен быть текстовым каналом.',
        BOT_MEMBER_UNAVAILABLE: 'Не удалось получить данные бота на этом сервере. Попробуйте еще раз.',
        MISSING_PERMISSIONS:
          'У бота недостаточно прав в этом канале. Убедитесь, что у бота есть права: **Просмотр канала**, **Отправка сообщений**, **Прикрепление файлов**, **Встраивание ссылок**.',
      };

      await interaction.reply({
        embeds: [errorEmbed('Не удалось настроить канал', messages[validation.reason] || 'Неизвестная ошибка.')],
        ephemeral: true,
      });
      return;
    }

    try {
      welcomeRepository.setWelcomeChannel(interaction.guild.id, channel.id);

      await interaction.reply({
        embeds: [
          successEmbed(
            'Канал приветствий настроен',
            `Приветственные карточки теперь будут отправляться в ${channel}.`
          ),
        ],
      });

      logger.info(`Канал приветствий для сервера ${interaction.guild.id} установлен: ${channel.id}`);
    } catch (err) {
      logger.error('Ошибка при сохранении настроек приветствий:', err);
      await interaction.reply({
        embeds: [errorEmbed('Ошибка', 'Произошла ошибка при сохранении настроек в базу данных.')],
        ephemeral: true,
      });
    }
  },
};
