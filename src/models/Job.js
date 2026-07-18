class Job {
  constructor(data) {
    this.id = data.id;
    this.command = data.command;
    this.state = data.state || 'pending';
    this.attempts = data.attempts || 0;
    this.max_retries = data.max_retries || 3;
    this.next_retry_at = data.next_retry_at || null;
    this.priority = data.priority || 0;
    this.run_at = data.run_at || null;
    this.output = data.output || null;
    this.error = data.error || null;
    this.timeout = data.timeout || null;
    this.created_at = data.created_at || Date.now();
    this.updated_at = data.updated_at || Date.now();
  }
}

module.exports = Job;
