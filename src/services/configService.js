const fs = require('fs');
const path = require('path');

const configPath = path.resolve(process.cwd(), 'config.json');

class ConfigService {
  getConfig() {
    try {
      if (!fs.existsSync(configPath)) {
        return { maxRetries: 3, backoffBase: 2, pollingInterval: 1000 };
      }
      const data = fs.readFileSync(configPath, 'utf8');
      return JSON.parse(data);
    } catch (err) {
      return { maxRetries: 3, backoffBase: 2, pollingInterval: 1000 };
    }
  }

  setConfig(key, value) {
    const config = this.getConfig();
    if (key === 'max-retries') config.maxRetries = parseInt(value, 10);
    else if (key === 'backoff-base') config.backoffBase = parseInt(value, 10);
    else if (key === 'polling-interval') config.pollingInterval = parseInt(value, 10);
    else throw new Error(`Unknown config key: ${key}`);

    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    return config;
  }
}

module.exports = new ConfigService();
