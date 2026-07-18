const db = require('../database/db');
const { generateId } = require('../utils/helpers');
const configService = require('./configService');
const Job = require('../models/Job');

class QueueService {
  enqueue(commandPayload) {
    const config = configService.getConfig();
    const id = commandPayload.id || generateId();
    
    let runAt = null;
    if (commandPayload.run_at) {
      if (typeof commandPayload.run_at === 'number') {
        runAt = commandPayload.run_at;
      } else if (typeof commandPayload.run_at === 'string') {
        if (commandPayload.run_at.startsWith('+')) {
          const match = commandPayload.run_at.match(/^\+(\d+)([smh])$/);
          if (match) {
            const val = parseInt(match[1], 10);
            const unit = match[2];
            const ms = unit === 's' ? val * 1000 : unit === 'm' ? val * 60 * 1000 : val * 60 * 60 * 1000;
            runAt = Date.now() + ms;
          }
        } else {
          const parsed = Date.parse(commandPayload.run_at);
          if (!isNaN(parsed)) {
            runAt = parsed;
          }
        }
      }
    }

    let timeout = null;
    if (commandPayload.timeout !== undefined) {
      if (typeof commandPayload.timeout === 'number') {
        timeout = commandPayload.timeout;
      } else if (typeof commandPayload.timeout === 'string') {
        const match = commandPayload.timeout.match(/^(\d+)(ms|s|m)?$/);
        if (match) {
          const val = parseInt(match[1], 10);
          const unit = match[2] || 'ms';
          timeout = unit === 'ms' ? val : unit === 's' ? val * 1000 : val * 60 * 1000;
        } else {
          const parsed = parseInt(commandPayload.timeout, 10);
          if (!isNaN(parsed)) timeout = parsed;
        }
      }
    }

    const job = new Job({
      id,
      command: commandPayload.command,
      max_retries: commandPayload.max_retries !== undefined ? parseInt(commandPayload.max_retries, 10) : config.maxRetries,
      priority: commandPayload.priority !== undefined ? parseInt(commandPayload.priority, 10) : 0,
      run_at: runAt,
      timeout: timeout
    });

    const stmt = db.prepare(`
      INSERT INTO jobs (id, command, state, attempts, max_retries, priority, run_at, timeout, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      job.id,
      job.command,
      job.state,
      job.attempts,
      job.max_retries,
      job.priority,
      job.run_at,
      job.timeout,
      job.created_at,
      job.updated_at
    );

    return job;
  }

  getJob(id) {
    const stmt = db.prepare('SELECT * FROM jobs WHERE id = ?');
    return stmt.get(id);
  }

  listJobs(state) {
    let query = 'SELECT * FROM jobs';
    let params = [];
    if (state) {
      query += ' WHERE state = ?';
      params.push(state);
    }
    query += ' ORDER BY created_at DESC';
    const stmt = db.prepare(query);
    return stmt.all(...params);
  }

  getStatus() {
    const stmt = db.prepare(`
      SELECT state, COUNT(*) as count 
      FROM jobs 
      GROUP BY state
    `);
    const rows = stmt.all();
    const status = {
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0,
      dead: 0
    };
    rows.forEach(row => {
      if (status[row.state] !== undefined) {
        status[row.state] = row.count;
      }
    });
    return status;
  }

  deleteJob(id) {
    const stmt = db.prepare('DELETE FROM jobs WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }
}

module.exports = new QueueService();
