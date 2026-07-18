const db = require('../database/db');
const { calculateDelay } = require('../utils/helpers');
const configService = require('./configService');
const logger = require('../utils/logger');

class RetryService {
  scheduleRetry(jobId, attempts, errorMsg) {
    const config = configService.getConfig();
    const delayMs = calculateDelay(config.backoffBase, attempts);
    const nextRetryAt = Date.now() + delayMs;

    const stmt = db.prepare(`
      UPDATE jobs 
      SET state = 'pending', 
          attempts = ?, 
          next_retry_at = ?, 
          error = ?, 
          updated_at = ?
      WHERE id = ?
    `);
    
    stmt.run(attempts, nextRetryAt, errorMsg, Date.now(), jobId);
    logger.info(`Job scheduled for retry: ${jobId}, Attempt: ${attempts}, Next retry in: ${delayMs}ms`);
  }
}

module.exports = new RetryService();
