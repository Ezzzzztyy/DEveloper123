const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const welcomeRepository = require('../database/welcomeRepository');
const { successEmbed, warningEmbed } = require('../utils/embeds');
const logger = require('../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('removewelcome')
    .setDescription('Отключить приветственные сообщения на этом сервере')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const settings = welcomeRepository.getWelcomeSettings(interaction.guild.id);

    if (!settings) {
      await interaction.reply({
        embeds: [warningEmbed('Приветствия не настроены', 'На этом сервере приветствия и так не были настроены.')],
        ephemeral: true,
      });
      return;
    }

    welcomeRepository.removeWelcomeSettings(interaction.guild.id);

    await interaction.reply({
      embeds: [successEmbed('Приветствия отключены', 'Приветственные сообщения больше не будут отправляться.')],
    });

    logger.info(`Приветствия отключены для сервера ${interaction.guild.id}`);
  },
};
