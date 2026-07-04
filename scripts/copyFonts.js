const fs = require('node:fs');
const path = require('node:path');

/**
 * Копирует шрифты DejaVu Sans (пакет dejavu-fonts-ttf) в assets/fonts,
 * чтобы @napi-rs/canvas всегда мог отрисовать текст (в том числе кириллицу),
 * даже если в контейнере Railway нет системных шрифтов.
 *
 * Если пользователь уже положил свои шрифты Poppins-Bold.ttf / Poppins-Regular.ttf
 * в assets/fonts - они не будут перезаписаны.
 */
function copyFonts() {
  const sourceDir = path.join(__dirname, '..', 'node_modules', 'dejavu-fonts-ttf', 'ttf');
  const targetDir = path.join(__dirname, '..', 'assets', 'fonts');

  if (!fs.existsSync(sourceDir)) {
    console.warn('[postinstall] Пакет dejavu-fonts-ttf не найден, пропускаем копирование шрифтов.');
    return;
  }

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const targetBold = path.join(targetDir, 'Fallback-Bold.ttf');
  const targetRegular = path.join(targetDir, 'Fallback-Regular.ttf');

  try {
    fs.copyFileSync(path.join(sourceDir, 'DejaVuSans-Bold.ttf'), targetBold);
    fs.copyFileSync(path.join(sourceDir, 'DejaVuSans.ttf'), targetRegular);
    console.log('[postinstall] Резервные шрифты (с поддержкой кириллицы) успешно установлены.');
  } catch (err) {
    console.warn('[postinstall] Не удалось скопировать резервные шрифты:', err.message);
  }
}

copyFonts();