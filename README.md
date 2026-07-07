# Discord Welcome Bot (в стиле Maki.gg)

Discord-бот на **Node.js + discord.js v14**, который автоматически генерирует
красивую приветственную карточку (тёмный минималистичный фон, крупный заголовок
**WELCOME**, круглый аватар и никнейм пользователя) и отправляет её в настроенный
канал при входе нового участника на сервер.

Настройки хранятся в **SQLite** (`better-sqlite3`) и сохраняются между
перезапусками, в том числе на Railway.

---

## 📁 Структура проекта

```
discord-welcome-bot/
├── commands/            # Slash-команды
│   ├── setwelcome.js
│   ├── removewelcome.js
│   ├── welcometest.js
│   └── welcomeinfo.js
├── events/               # Обработчики событий Discord
│   ├── ready.js
│   ├── guildMemberAdd.js
│   ├── interactionCreate.js
│   └── error.js
├── handlers/             # Загрузчики команд/событий + регистрация slash-команд
│   ├── loadCommands.js
│   ├── loadEvents.js
│   └── deployCommands.js
├── database/             # SQLite база данных
│   ├── db.js
│   └── welcomeRepository.js
├── utils/                # Вспомогательные модули
│   ├── welcomeCard.js    # Генерация PNG-карточки (canvas)
│   ├── welcomeSender.js  # Логика отправки + проверка прав/канала
│   ├── embeds.js         # Красивые Embed-шаблоны
│   └── logger.js         # Логирование
├── assets/fonts/         # (опционально) кастомные шрифты
├── index.js              # Точка входа
├── package.json
├── .env.example
├── .gitignore
├── Procfile
└── README.md
```

---

## 🧾 Slash-команды

| Команда           | Описание                                             | Права           |
|--------------------|-------------------------------------------------------|------------------|
| `/setwelcome`      | Настроить канал приветствий (`channel`)                | Manage Server    |
| `/removewelcome`   | Выключить приветствия                                  | Manage Server    |
| `/welcometest`     | Отправить тестовую карточку в настроенный канал         | Manage Server    |
| `/welcomeinfo`     | Показать текущие настройки (канал, статус)              | Manage Server    |

---

## 🚀 Пошаговая инструкция запуска

### 1. Создание Discord-приложения и бота

1. Перейдите на https://discord.com/developers/applications
2. Нажмите **New Application**, задайте имя (например, `Welcome Bot`).
3. В левом меню откройте вкладку **Bot**.
4. Нажмите **Reset Token** (или **Add Bot**, если бот создаётся впервые) и
   скопируйте **TOKEN** — он понадобится позже (переменная `TOKEN`).

   ⚠️ Никогда не публикуйте токен и не заливайте `.env` файл на GitHub.

### 2. Где взять TOKEN и CLIENT_ID

- **TOKEN** — вкладка **Bot** → кнопка **Reset Token**.
- **CLIENT_ID** — вкладка **General Information** → поле **Application ID**
  (это и есть `CLIENT_ID`).

### 3. Включение необходимых Intents

Во вкладке **Bot** прокрутите до раздела **Privileged Gateway Intents** и
включите:

- ✅ **SERVER MEMBERS INTENT** (обязательно — без него бот не увидит новых участников)

Сохраните изменения (**Save Changes**).

### 4. Приглашение бота на сервер

1. Перейдите во вкладку **OAuth2 → URL Generator**.
2. В **Scopes** выберите: `bot`, `applications.commands`.
3. В **Bot Permissions** выберите как минимум:
   - View Channels
   - Send Messages
   - Embed Links
   - Attach Files
   - Use Slash Commands
4. Скопируйте сгенерированную ссылку внизу страницы, откройте её в браузере
   и добавьте бота на нужный сервер.

### 5. Установка зависимостей локально (для теста, необязательно для Railway)

```bash
npm install
```

### 6. Настройка переменных окружения

Скопируйте `.env.example` в `.env` и заполните значения:

```bash
cp .env.example .env
```

```
TOKEN=ваш_токен_бота
CLIENT_ID=ваш_client_id
GUILD_ID=            # необязательно, для быстрой регистрации команд при разработке
```

### 7. Регистрация Slash-команд

Команды регистрируются **автоматически при каждом запуске бота** (см.
`events/ready.js`). Также их можно зарегистрировать вручную:

```bash
npm run deploy-commands
```

Если указан `GUILD_ID` — команды появятся на сервере мгновенно. Если
`GUILD_ID` не задан — команды регистрируются глобально (обновление занимает
до 1 часа на всех серверах, где установлен бот).

### 8. Локальный запуск

```bash
npm start
```

Если всё настроено верно, в консоли появится:

```
[INFO] Бот запущен как WelcomeBot#0000 (...)
```

---

## ☁️ Деплой на Railway

### 1. Загрузка проекта на GitHub

```bash
git init
git add .
git commit -m "Initial commit: Discord Welcome Bot"
git branch -M main
git remote add origin https://github.com/ВАШ_ЛОГИН/discord-welcome-bot.git
git push -u origin main
```

> Убедитесь, что файл `.env` **не** попал в репозиторий — он уже добавлен в
> `.gitignore`.

### 2. Подключение GitHub к Railway

1. Зайдите на https://railway.app и авторизуйтесь через GitHub.
2. Нажмите **New Project → Deploy from GitHub repo**.
3. Выберите репозиторий `discord-welcome-bot`.
4. Railway автоматически определит Node.js-проект по `package.json`.

### 3. Создание переменных окружения на Railway

1. Откройте созданный проект → вкладка **Variables**.
2. Добавьте переменные:
   - `TOKEN` = ваш токен бота
   - `CLIENT_ID` = ваш Application ID
   - (опционально) `GUILD_ID` = ID сервера для мгновенной регистрации команд

### 4. Deploy

Railway автоматически соберёт и запустит проект после сохранения переменных
(команда запуска берётся из `package.json` → `scripts.start`, т.е. `node index.js`).
Если деплой не запустился сам — нажмите **Deploy** вручную во вкладке **Deployments**.

### 5. Проверка, что бот работает 24/7

1. Во вкладке **Deployments** откройте последний деплой → **View Logs**.
   Вы должны увидеть:
   ```
   [INFO] Бот запущен как WelcomeBot#0000 (...)
   [INFO] Зарегистрировано N slash-команд...
   ```
2. В Discord бот должен отображаться **онлайн** (зелёный статус) со статусом
   "Смотрит за новыми участниками 👀".
3. Проверьте команды: `/welcomeinfo`, `/setwelcome`, `/welcometest`.
4. Railway автоматически перезапускает процесс при падении (crash) —
   благодаря глобальной обработке ошибок (`unhandledRejection`,
   `uncaughtException` в `index.js`) бот не будет "падать" на обычных ошибках
   в командах или при генерации карточек.

---

## 🛡️ Обработка ошибок и надёжность

- Все ошибки в slash-командах перехватываются в `events/interactionCreate.js`
  и не приводят к падению процесса.
- Если у бота нет прав в настроенном канале, либо канал был удалён — при
  попытке отправки приветствия настройки **автоматически удаляются** из базы
  данных (`utils/welcomeSender.js`), чтобы не спамить ошибками при каждом
  новом участнике.
- `/setwelcome` заранее проверяет права бота в канале и сообщает точную
  причину, если что-то не так.
- Ошибки логируются в консоль с меткой времени (`utils/logger.js`) — удобно
  смотреть в Railway → Logs.

---

## 🧩 Технологии

- [discord.js](https://discord.js.org/) v14
- [@napi-rs/canvas](https://github.com/Brooooooklyn/canvas) — генерация PNG-изображений без нативных зависимостей ImageMagick
- [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) — быстрая синхронная SQLite база
- [dotenv](https://github.com/motdotla/dotenv) — переменные окружения

---

## 📄 Лицензия

MIT — используйте и модифицируйте свободно.
#   w e l c o m e - b o t  
 #   d e v d e v  
 