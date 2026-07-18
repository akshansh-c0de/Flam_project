const db = require('../database/db');

function lockJob(jobId) {
  const stmt = db.prepare(`
    UPDATE jobs 
    SET state = 'processing', updated_at = ? 
    WHERE id = ? AND state = 'pending'
  `);
  
  const result = stmt.run(Date.now(), jobId);
  return result.changes > 0;
}

module.exports = { lockJob };
