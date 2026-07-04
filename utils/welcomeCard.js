const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const path = require('node:path');
const fs = require('node:fs');
const logger = require('./logger');

const CARD_WIDTH = 900;
const CARD_HEIGHT = 500;
const AVATAR_SIZE = 200;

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
 * Рисует скругленный прямоугольник (используется для фона карточки).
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
 * Генерирует PNG-буфер карточки приветствия: темный минималистичный фон,
 * круглый аватар с белой обводкой сверху, жирный заголовок "Добро пожаловать"
 * и никнейм пользователя снизу обычным шрифтом.
 *
 * @param {object} options
 * @param {string} options.username - Отображаемое имя пользователя (username)
 * @param {string} options.avatarURL - Прямая ссылка на аватар (PNG/JPG)
 * @returns {Promise<Buffer>} PNG буфер изображения
 */
async function generateWelcomeCard({ username, avatarURL }) {
  const canvas = createCanvas(CARD_WIDTH, CARD_HEIGHT);
  const ctx = canvas.getContext('2d');

  // --- Фон: темный минималистичный, слегка скругленная карточка ---
  ctx.save();
  drawRoundedRect(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, 20);
  ctx.clip();
  ctx.fillStyle = '#1e1f22';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.restore();

  // Тонкая рамка по краю карточки
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 2, 2, CARD_WIDTH - 4, CARD_HEIGHT - 4, 20);
  ctx.stroke();
  ctx.restore();

  // --- Круглый аватар пользователя с белой обводкой ---
  const avatarX = CARD_WIDTH / 2;
  const avatarY = 160;

  try {
    let avatarImage;
    try {
      avatarImage = await loadImage(avatarURL);
    } catch (fetchErr) {
      logger.warn(`Не удалось загрузить аватар пользователя по URL, используется заглушка. (${fetchErr.message})`);
      avatarImage = null;
    }

    // Белое кольцо-обводка вокруг аватара
    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, AVATAR_SIZE / 2 + 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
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

  // --- Заголовок "Добро пожаловать" ---
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 52px "${fontFamilyBold}"`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Добро пожаловать', CARD_WIDTH / 2, 350);
  ctx.restore();

  // --- Никнейм пользователя ---
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `400 34px "${fontFamilyRegular}"`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  const maxNameWidth = CARD_WIDTH - 120;
  const displayName = fitText(ctx, username, maxNameWidth);
  ctx.fillText(displayName, CARD_WIDTH / 2, 410);
  ctx.restore();

  return canvas.encode('png');
}

module.exports = { generateWelcomeCard };