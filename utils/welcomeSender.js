const { AttachmentBuilder, ChannelType, PermissionsBitField } = require('discord.js');
const { generateWelcomeCard } = require('./welcomeCard');
const welcomeRepository = require('../database/welcomeRepository');
const logger = require('./logger');

const REQUIRED_PERMISSIONS = [
  PermissionsBitField.Flags.ViewChannel,
  PermissionsBitField.Flags.SendMessages,
  PermissionsBitField.Flags.AttachFiles,
  PermissionsBitField.Flags.EmbedLinks,
];

/**
 * Проверяет, что канал существует, является текстовым и у бота есть права писать в него.
 * @returns {{ ok: boolean, reason?: string, channel?: import('discord.js').TextChannel }}
 */
function validateWelcomeChannel(guild, channelId) {
  const channel = guild.channels.cache.get(channelId);

  if (!channel) {
    return { ok: false, reason: 'CHANNEL_NOT_FOUND' };
  }

  const isTextBased =
    channel.type === ChannelType.GuildText || channel.type === ChannelType.GuildAnnouncement;

  if (!isTextBased) {
    return { ok: false, reason: 'CHANNEL_NOT_TEXT' };
  }

  const botMember = guild.members.me;
  if (!botMember) {
    return { ok: false, reason: 'BOT_MEMBER_UNAVAILABLE' };
  }

  const permissions = channel.permissionsFor(botMember);
  if (!permissions || !permissions.has(REQUIRED_PERMISSIONS)) {
    return { ok: false, reason: 'MISSING_PERMISSIONS' };
  }

  return { ok: true, channel };
}

/**
 * Формирует и отправляет карточку приветствия в настроенный канал сервера.
 * Если настройки некорректны (канал удален / нет прав), настройки автоматически
 * удаляются из базы данных, чтобы не спамить ошибками при каждом входе участника.
 *
 * @param {import('discord.js').Guild} guild
 * @param {import('discord.js').GuildMember} member
 * @returns {Promise<{ sent: boolean, reason?: string }>}
 */
async function sendWelcomeCard(guild, member) {
  const settings = welcomeRepository.getWelcomeSettings(guild.id);

  if (!settings || !settings.enabled) {
    return { sent: false, reason: 'NOT_CONFIGURED' };
  }

  const validation = validateWelcomeChannel(guild, settings.channel_id);

  if (!validation.ok) {
    logger.warn(
      `Некорректные настройки приветствий на сервере ${guild.id} (${guild.name}): ${validation.reason}. Настройки удалены.`
    );
    welcomeRepository.removeWelcomeSettings(guild.id);
    return { sent: false, reason: validation.reason };
  }

  try {
    const avatarURL = member.user.displayAvatarURL({ extension: 'png', size: 256 });
    const memberCount = guild.memberCount;

    const buffer = await generateWelcomeCard({
      username: member.user.username,
      avatarURL,
      subtitle: `Ты участник №${memberCount} на сервере ${guild.name}`,
    });

    const attachment = new AttachmentBuilder(buffer, { name: 'welcome.png' });

    await validation.channel.send({
      content: `👋 Добро пожаловать, <@${member.id}>!`,
      files: [attachment],
    });

    return { sent: true };
  } catch (err) {
    logger.error(`Не удалось отправить карточку приветствия на сервере ${guild.id}:`, err);
    return { sent: false, reason: 'SEND_FAILED' };
  }
}

module.exports = { sendWelcomeCard, validateWelcomeChannel };
