const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const path = require('node:path');
const fs = require('node:fs');
const logger = require('./logger');

const CARD_WIDTH = 900;
const CARD_HEIGHT = 500;
const AVATAR_SIZE = 200;

// Регистрируем шрифты для canvas. @napi-rs/canvas - это нативный рендерер без
// доступа к системным/браузерным шрифтам "из коробки", поэтому шрифт ОБЯЗАТЕЛЬНО
// нужно зарегистрировать явно через GlobalFonts, иначе текст не будет отрисован
// вообще (без ошибок - просто пустое место).
//
// Приоритет:
// 1) Кастомный шрифт Poppins, если он положен в assets/fonts (см. assets/fonts/README.md)
// 2) Резервный шрифт DejaVu Sans (пакет dejavu-fonts-ttf), который копируется
//    в assets/fonts автоматически при npm install (см. scripts/copyFonts.js).
//    DejaVu Sans поддерживает кириллицу, поэтому русские никнеймы отображаются корректно.
const fontsDir = path.join(__dirname, '..', 'assets', 'fonts');
let fontFamilyBold = null;
let fontFamilyRegular = null;

function tryRegister(filePath, familyName) {
  if (!fs.existsSync(filePath)) return null;
  try {
    GlobalFonts.registerFromPath(filePath, familyName);
    return familyName;
  } catch (err) {
    logger.warn(`Не удалось зарегистрировать шрифт ${filePath}:`, err.message);
    return null;
  }
}

fontFamilyBold =
  tryRegister(path.join(fontsDir, 'Poppins-Bold.ttf'), 'Poppins Bold') ||
  tryRegister(path.join(fontsDir, 'Fallback-Bold.ttf'), 'Fallback Bold');

fontFamilyRegular =
  tryRegister(path.join(fontsDir, 'Poppins-Regular.ttf'), 'Poppins Regular') ||
  tryRegister(path.join(fontsDir, 'Fallback-Regular.ttf'), 'Fallback Regular');

if (!fontFamilyBold || !fontFamilyRegular) {
  logger.error(
    'Не удалось зарегистрировать ни один шрифт для генерации карточки приветствия. ' +
      'Текст на карточке не будет отображаться. Убедитесь, что зависимость "dejavu-fonts-ttf" установлена и выполнялся "npm install".'
  );
}

// Финальный fallback на случай полного отсутствия файлов - без кавычек,
// т.к. кавычки вокруг родового имени семейства ломают разбор строки шрифта.
fontFamilyBold = fontFamilyBold || 'sans-serif';
fontFamilyRegular = fontFamilyRegular || 'sans-serif';

const GENERIC_FONT_FAMILIES = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy']);

/**
 * Строит корректную CSS-подобную строку шрифта для canvas.
 * Родовые имена (sans-serif и т.д.) НЕ оборачиваются в кавычки, так как
 * кавычки вокруг них ломают разбор шрифта в canvas и текст просто не рисуется.
 * Имена с пробелами (например, "Fallback Bold") оборачиваются в кавычки.
 */
function buildFont(weight, size, family) {
  const safeFamily = GENERIC_FONT_FAMILIES.has(family) ? family : `"${family}"`;
  return `${weight} ${size}px ${safeFamily}`;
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
      ctx.font = buildFont(700, 90, fontFamilyBold);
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
  ctx.font = buildFont(700, 52, fontFamilyBold);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Добро пожаловать', CARD_WIDTH / 2, 350);
  ctx.restore();

  // --- Никнейм пользователя ---
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = buildFont(400, 34, fontFamilyRegular);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  const maxNameWidth = CARD_WIDTH - 120;
  const displayName = fitText(ctx, username, maxNameWidth);
  ctx.fillText(displayName, CARD_WIDTH / 2, 410);
  ctx.restore();

  return canvas.encode('png');
}

module.exports = { generateWelcomeCard };