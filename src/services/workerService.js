const db = require('../database/db');
const { lockJob } = require('../utils/lock');
const { executeCommand } = require('../utils/executor');
const logger = require('../utils/logger');
const retryService = require('./retryService');
const dlqService = require('./dlqService');

class WorkerService {
  getNextJob() {
    const now = Date.now();
    const stmt = db.prepare(`
      SELECT * FROM jobs 
      WHERE state = 'pending' 
        AND (run_at IS NULL OR run_at <= ?)
        AND (next_retry_at IS NULL OR next_retry_at <= ?)
      ORDER BY priority DESC, created_at ASC 
      LIMIT 1
    `);
    return stmt.get(now, now);
  }

  async processJob(job) {
    if (!lockJob(job.id)) {
      return false; // Could not get lock
    }

    logger.info(`Job picked: ${job.id}`);
    
    try {
      const result = await executeCommand(job.command, job.timeout);
      
      const stmt = db.prepare(`
        UPDATE jobs 
        SET state = 'completed', output = ?, updated_at = ? 
        WHERE id = ?
      `);
      stmt.run(result.stdout || 'Success', Date.now(), job.id);
      
      logger.info(`Job completed: ${job.id}`, { executionTime: result.executionTime });
    } catch (error) {
      logger.error(`Job failed: ${job.id}`, { error: error.error, stderr: error.stderr });
      
      const newAttempts = job.attempts + 1;
      
      if (newAttempts >= job.max_retries) {
        dlqService.moveToDlq(job.id, error.error || error.stderr);
      } else {
        retryService.scheduleRetry(job.id, newAttempts, error.error || error.stderr);
      }
    }
    return true;
  }
}

module.exports = new WorkerService();
