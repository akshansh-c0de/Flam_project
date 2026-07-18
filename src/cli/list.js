const { Command } = require('commander');
const queueService = require('../services/queueService');

const listCmd = new Command('list')
  .description('List jobs')
  .option('-s, --state <state>', 'Filter jobs by state (e.g., pending, completed, failed, dead)')
  .action((options) => {
    const jobs = queueService.listJobs(options.state);
    if (jobs.length === 0) {
      console.log('No jobs found.');
      return;
    }
    
    console.table(jobs.map(job => ({
      ID: job.id,
      Command: job.command.length > 20 ? job.command.substring(0, 20) + '...' : job.command,
      State: job.state,
      Attempts: `${job.attempts}/${job.max_retries}`,
      CreatedAt: new Date(job.created_at).toLocaleString()
    })));
  });

module.exports = listCmd;
