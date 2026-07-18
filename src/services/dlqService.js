const db = require('../database/db');
const logger = require('../utils/logger');

class DlqService {
  moveToDlq(jobId, errorMsg) {
    const stmt = db.prepare(`
      UPDATE jobs 
      SET state = 'dead', 
          error = ?, 
          updated_at = ?
      WHERE id = ?
    `);
    
    stmt.run(errorMsg, Date.now(), jobId);
    logger.warn(`Job moved to DLQ: ${jobId}`);
  }

  listDlq() {
    const stmt = db.prepare(`SELECT * FROM jobs WHERE state = 'dead' ORDER BY updated_at DESC`);
    return stmt.all();
  }

  retryDlq(jobId) {
    const stmt = db.prepare(`
      UPDATE jobs 
      SET state = 'pending', 
          attempts = 0, 
          next_retry_at = NULL, 
          error = NULL, 
          updated_at = ?
      WHERE id = ? AND state = 'dead'
    `);
    
    const result = stmt.run(Date.now(), jobId);
    if (result.changes > 0) {
      logger.info(`Job recovered from DLQ: ${jobId}`);
      return true;
    }
    return false;
  }
}

module.exports = new DlqService();
