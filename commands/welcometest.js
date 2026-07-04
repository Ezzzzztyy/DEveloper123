const { SlashCommandBuilder, AttachmentBuilder, PermissionFlagsBits } = require('discord.js');
const { generateWelcomeCard } = require('../utils/welcomeCard');
const welcomeRepository = require('../database/welcomeRepository');
const { errorEmbed, infoEmbed } = require('../utils/embeds');
const logger = require('../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('welcometest')
    .setDescription('Отправить тестовую карточку приветствия в настроенный канал')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const settings = welcomeRepository.getWelcomeSettings(interaction.guild.id);

    if (!settings || !settings.enabled) {
      await interaction.reply({
        embeds: [
          errorEmbed(
            'Приветствия не настроены',
            'Сначала настройте канал приветствий с помощью команды `/setwelcome`.'
          ),
        ],
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply();

    try {
      const member = interaction.member;
      const avatarURL = interaction.user.displayAvatarURL({ extension: 'png', size: 256 });

      const buffer = await generateWelcomeCard({
        username: interaction.user.username,
        avatarURL,
        subtitle: `Ты участник №${interaction.guild.memberCount} на сервере ${interaction.guild.name}`,
      });

      const attachment = new AttachmentBuilder(buffer, { name: 'welcome-test.png' });
      const channel = interaction.guild.channels.cache.get(settings.channel_id);

      if (!channel) {
        welcomeRepository.removeWelcomeSettings(interaction.guild.id);
        await interaction.editReply({
          embeds: [
            errorEmbed(
              'Канал не найден',
              'Настроенный канал больше не существует. Настройки приветствий были сброшены. Настройте канал заново через `/setwelcome`.'
            ),
          ],
        });
        return;
      }

      await channel.send({
        content: `🧪 Тестовое приветствие для ${member}`,
        files: [attachment],
      });

      await interaction.editReply({
        embeds: [infoEmbed('Тест выполнен', `Тестовая карточка приветствия отправлена в ${channel}.`)],
      });
    } catch (err) {
      logger.error('Ошибка при генерации тестовой карточки:', err);
      await interaction.editReply({
        embeds: [errorEmbed('Ошибка', 'Не удалось сгенерировать или отправить тестовую карточку.')],
      });
    }
  },
};
