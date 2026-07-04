const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const path = require('node:path');
const fs = require('node:fs');
const logger = require('./logger');

const CARD_WIDTH = 1024;
const CARD_HEIGHT = 450;
const AVATAR_SIZE = 180;

// Регистрируем шрифты, если они присутствуют в assets/fonts.
// Если файлов нет - canvas будет использовать системный шрифт по умолчанию,
// поэтому бот не упадет даже без кастомных шрифтов.
const fontsDir = path.join(__dirname, '..', 'assets', 'fonts');
let fontFamilyBold = 'sans-serif';
let fontFamilyRegular = 'sans-serif';

try {
  const boldPath = path.join(fontsDir, 'Poppins-Bold.ttf');
  const regularPath = path.join(fontsDir, 'Poppins-Regular.ttf');

  if (fs.existsSync(boldPath)) {
    GlobalFonts.registerFromPath(boldPath, 'Poppins Bold');
    fontFamilyBold = 'Poppins Bold';
  }
  if (fs.existsSync(regularPath)) {
    GlobalFonts.registerFromPath(regularPath, 'Poppins Regular');
    fontFamilyRegular = 'Poppins Regular';
  }
} catch (err) {
  logger.warn('Не удалось загрузить кастомные шрифты, используется системный шрифт по умолчанию.', err);
}

/**
 * Рисует скругленный прямоугольник (используется для фоновых элементов).
 */
function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

/**
 * Обрезает и сокращает слишком длинный текст, добавляя многоточие.
 */
function fitText(ctx, text, maxWidth) {
  let current = text;
  if (ctx.measureText(current).width <= maxWidth) return current;

  while (current.length > 1 && ctx.measureText(`${current}…`).width > maxWidth) {
    current = current.slice(0, -1);
  }
  return `${current}…`;
}

/**
 * Генерирует PNG-буфер карточки приветствия в стиле Maki.gg:
 * темный минималистичный фон, крупный заголовок WELCOME,
 * круглый аватар пользователя и его никнейм снизу.
 *
 * @param {object} options
 * @param {string} options.username - Отображаемое имя пользователя
 * @param {string} options.avatarURL - Прямая ссылка на аватар (PNG/JPG)
 * @param {string} [options.subtitle] - Дополнительный текст (например, "Участник #42")
 * @returns {Promise<Buffer>} PNG буфер изображения
 */
async function generateWelcomeCard({ username, avatarURL, subtitle }) {
  const canvas = createCanvas(CARD_WIDTH, CARD_HEIGHT);
  const ctx = canvas.getContext('2d');

  // --- Фон: темный градиент с легким виньетированием ---
  const bgGradient = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  bgGradient.addColorStop(0, '#0f0f14');
  bgGradient.addColorStop(1, '#1a1a22');
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Декоративные размытые круги на фоне (минималистичный акцент, как у Maki.gg)
  ctx.save();
  ctx.globalAlpha = 0.18;
  const accentGradient1 = ctx.createRadialGradient(
    CARD_WIDTH * 0.85, CARD_HEIGHT * 0.15, 10,
    CARD_WIDTH * 0.85, CARD_HEIGHT * 0.15, 260
  );
  accentGradient1.addColorStop(0, '#5865F2');
  accentGradient1.addColorStop(1, 'rgba(88, 101, 242, 0)');
  ctx.fillStyle = accentGradient1;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  const accentGradient2 = ctx.createRadialGradient(
    CARD_WIDTH * 0.1, CARD_HEIGHT * 0.9, 10,
    CARD_WIDTH * 0.1, CARD_HEIGHT * 0.9, 220
  );
  accentGradient2.addColorStop(0, '#5865F2');
  accentGradient2.addColorStop(1, 'rgba(88, 101, 242, 0)');
  ctx.fillStyle = accentGradient2;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.restore();

  // Тонкая рамка по краю карточки
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 4, 4, CARD_WIDTH - 8, CARD_HEIGHT - 8, 24);
  ctx.stroke();
  ctx.restore();

  // --- Заголовок WELCOME ---
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 68px "${fontFamilyBold}"`;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(88, 101, 242, 0.45)';
  ctx.shadowBlur = 25;
  ctx.fillText('WELCOME', CARD_WIDTH / 2, 100);
  ctx.restore();

  // Тонкая горизонтальная линия-разделитель под заголовком
  ctx.save();
  const lineGradient = ctx.createLinearGradient(CARD_WIDTH / 2 - 80, 0, CARD_WIDTH / 2 + 80, 0);
  lineGradient.addColorStop(0, 'rgba(88, 101, 242, 0)');
  lineGradient.addColorStop(0.5, 'rgba(88, 101, 242, 0.9)');
  lineGradient.addColorStop(1, 'rgba(88, 101, 242, 0)');
  ctx.strokeStyle = lineGradient;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(CARD_WIDTH / 2 - 80, 122);
  ctx.lineTo(CARD_WIDTH / 2 + 80, 122);
  ctx.stroke();
  ctx.restore();

  // --- Круглый аватар пользователя ---
  const avatarX = CARD_WIDTH / 2;
  const avatarY = 250;

  try {
    let avatarImage;
    try {
      avatarImage = await loadImage(avatarURL);
    } catch (fetchErr) {
      logger.warn(`Не удалось загрузить аватар пользователя по URL, используется заглушка. (${fetchErr.message})`);
      avatarImage = null;
    }

    // Внешнее свечение/кольцо вокруг аватара
    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, AVATAR_SIZE / 2 + 10, 0, Math.PI * 2);
    ctx.strokeStyle = '#5865F2';
    ctx.lineWidth = 6;
    ctx.shadowColor = 'rgba(88, 101, 242, 0.6)';
    ctx.shadowBlur = 30;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, AVATAR_SIZE / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    if (avatarImage) {
      ctx.drawImage(
        avatarImage,
        avatarX - AVATAR_SIZE / 2,
        avatarY - AVATAR_SIZE / 2,
        AVATAR_SIZE,
        AVATAR_SIZE
      );
    } else {
      // Заглушка, если аватар не удалось загрузить
      ctx.fillStyle = '#2b2b36';
      ctx.fillRect(avatarX - AVATAR_SIZE / 2, avatarY - AVATAR_SIZE / 2, AVATAR_SIZE, AVATAR_SIZE);
      ctx.fillStyle = '#8a8a9a';
      ctx.font = `700 90px "${fontFamilyBold}"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', avatarX, avatarY + 8);
    }
    ctx.restore();
  } catch (err) {
    logger.error('Ошибка при отрисовке аватара:', err);
  }

  // --- Никнейм пользователя ---
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 44px "${fontFamilyBold}"`;
  ctx.fillStyle = '#ffffff';
  const maxNameWidth = CARD_WIDTH - 120;
  const displayName = fitText(ctx, username, maxNameWidth);
  ctx.fillText(displayName, CARD_WIDTH / 2, 375);
  ctx.restore();

  // --- Подзаголовок (опционально) ---
  if (subtitle) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `400 26px "${fontFamilyRegular}"`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    const maxSubtitleWidth = CARD_WIDTH - 160;
    const displaySubtitle = fitText(ctx, subtitle, maxSubtitleWidth);
    ctx.fillText(displaySubtitle, CARD_WIDTH / 2, 415);
    ctx.restore();
  }

  return canvas.encode('png');
}

module.exports = { generateWelcomeCard };
