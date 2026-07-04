function timestamp() {
  return new Date().toISOString();
}

const logger = {
  info(message, ...args) {
    console.log(`[INFO] [${timestamp()}] ${message}`, ...args);
  },
  warn(message, ...args) {
    console.warn(`[WARN] [${timestamp()}] ${message}`, ...args);
  },
  error(message, ...args) {
    console.error(`[ERROR] [${timestamp()}] ${message}`, ...args);
  },
  debug(message, ...args) {
    if (process.env.DEBUG === 'true') {
      console.debug(`[DEBUG] [${timestamp()}] ${message}`, ...args);
    }
  },
};

module.exports = logger;
