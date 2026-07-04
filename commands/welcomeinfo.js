const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const welcomeRepository = require('../database/welcomeRepository');
const { validateWelcomeChannel } = require('../utils/welcomeSender');
const { infoEmbed, warningEmbed } = require('../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('welcomeinfo')
    .setDescription('Показать текущие настройки приветствий на этом сервере')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const settings = welcomeRepository.getWelcomeSettings(interaction.guild.id);

    if (!settings) {
      await interaction.reply({
        embeds: [
          warningEmbed(
            'Приветствия не настроены',
            'На этом сервере приветствия еще не были настроены. Используйте `/setwelcome`, чтобы включить их.'
          ),
        ],
        ephemeral: true,
      });
      return;
    }

    const validation = validateWelcomeChannel(interaction.guild, settings.channel_id);
    const channelMention = validation.ok ? `<#${settings.channel_id}>` : `⚠️ Канал недоступен (ID: ${settings.channel_id})`;
    const statusText = settings.enabled ? '🟢 Включены' : '🔴 Отключены';

    const embed = infoEmbed('Настройки приветствий', 'Текущая конфигурация системы приветствий на этом сервере:')
      .addFields(
        { name: 'Статус', value: statusText, inline: true },
        { name: 'Канал', value: channelMention, inline: true },
        { name: 'Обновлено', value: `<t:${Math.floor(settings.updated_at / 1000)}:R>`, inline: true }
      );

    await interaction.reply({ embeds: [embed] });
  },
};
