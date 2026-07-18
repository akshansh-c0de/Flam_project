const { Command } = require('commander');
const Worker = require('../workers/worker');
const logger = require('../utils/logger');
const fs = require('fs');
const path = require('path');

const pidFile = path.resolve(process.cwd(), 'workers.pid');

const workerCmd = new Command('worker')
  .description('Manage workers');

workerCmd
  .command('start')
  .description('Start background workers')
  .option('-c, --count <number>', 'Number of workers to start', '1')
  .action((options) => {
    const count = parseInt(options.count, 10);
    if (isNaN(count) || count < 1) {
      console.error('Error: Worker count must be at least 1.');
      process.exit(1);
    }

    const workers = [];
    for (let i = 0; i < count; i++) {
      const worker = new Worker(`w-${i + 1}`);
      workers.push(worker);
      worker.start();
    }

    fs.writeFileSync(pidFile, process.pid.toString());
    console.log(`Started ${count} worker(s). Press Ctrl+C to exit.`);

    // Graceful shutdown
    const shutdown = async () => {
      console.log('\nShutting down workers...');
      await Promise.all(workers.map(w => w.stop()));
      if (fs.existsSync(pidFile)) {
        fs.unlinkSync(pidFile);
      }
      process.exit(0);
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  });

workerCmd
  .command('stop')
  .description('Stop running workers')
  .action(() => {
    if (fs.existsSync(pidFile)) {
      const pid = fs.readFileSync(pidFile, 'utf8');
      try {
        process.kill(parseInt(pid, 10), 'SIGTERM');
        console.log('Stop signal sent to workers.');
      } catch (e) {
        console.log('Workers are not running or process already terminated.');
        fs.unlinkSync(pidFile);
      }
    } else {
      console.log('No workers currently running.');
    }
  });

module.exports = workerCmd;
