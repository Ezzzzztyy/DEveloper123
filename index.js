require('dotenv').config();
const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');
const { loadCommands } = require('./handlers/loadCommands');
const { loadEvents } = require('./handlers/loadEvents');
const logger = require('./utils/logger');

const { TOKEN, CLIENT_ID } = process.env;

if (!TOKEN) {
  logger.error('Переменная окружения TOKEN не задана. Создайте .env файл на основе .env.example.');
  process.exit(1);
}

if (!CLIENT_ID) {
  logger.error('Переменная окружения CLIENT_ID не задана. Создайте .env файл на основе .env.example.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
  ],
  partials: [Partials.GuildMember, Partials.User],
});

client.commands = new Collection();

loadCommands(client);
loadEvents(client);

// Глобальная обработка необработанных ошибок, чтобы процесс не падал на Railway.
process.on('unhandledRejection', (reason) => {
  logger.error('Необработанный Promise rejection:', reason);
});

process.on('uncaughtException', (err) => {
  logger.error('Необработанное исключение:', err);
});

client.login(TOKEN).catch((err) => {
  logger.error('Не удалось выполнить вход бота. Проверьте корректность TOKEN.', err);
  process.exit(1);
});
