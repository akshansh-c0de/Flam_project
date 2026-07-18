const { Command } = require('commander');
const configService = require('../services/configService');

const configCmd = new Command('config')
  .description('Manage configuration');

configCmd
  .command('set <key> <value>')
  .description('Set a configuration value (keys: max-retries, backoff-base, polling-interval)')
  .action((key, value) => {
    try {
      const config = configService.setConfig(key, value);
      console.log(`Successfully updated ${key}.`);
      console.log('Current config:', config);
    } catch (err) {
      console.error(err.message);
    }
  });

configCmd
  .command('show')
  .description('Show current configuration')
  .action(() => {
    const config = configService.getConfig();
    console.log('--- Current Configuration ---');
    console.log(`Max Retries:      ${config.maxRetries}`);
    console.log(`Backoff Base:     ${config.backoffBase}`);
    console.log(`Polling Interval: ${config.pollingInterval} ms`);
  });

module.exports = configCmd;
