const { delay } = require('../utils/helpers');
const workerService = require('../services/workerService');
const configService = require('../services/configService');
const logger = require('../utils/logger');

class Worker {
  constructor(id) {
    this.id = id;
    this.isRunning = false;
    this.currentJob = null;
  }

  async start() {
    this.isRunning = true;
    logger.info(`Worker ${this.id} started`);
    const config = configService.getConfig();

    while (this.isRunning) {
      try {
        const job = workerService.getNextJob();
        if (job) {
          this.currentJob = job.id;
          await workerService.processJob(job);
          this.currentJob = null;
        } else {
          await delay(config.pollingInterval);
        }
      } catch (error) {
        logger.error(`Worker ${this.id} encountered an error:`, { error: error.message || error });
        await delay(config.pollingInterval);
      }
    }
    
    logger.info(`Worker ${this.id} stopped`);
  }

  async stop() {
    logger.info(`Worker ${this.id} shutting down...`);
    this.isRunning = false;
    // Wait for the current job to finish
    while (this.currentJob) {
      await delay(100);
    }
  }
}

module.exports = Worker;
