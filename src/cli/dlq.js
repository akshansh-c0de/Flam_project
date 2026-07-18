const { Command } = require('commander');
const dlqService = require('../services/dlqService');

const dlqCmd = new Command('dlq')
  .description('Manage Dead Letter Queue');

dlqCmd
  .command('list')
  .description('List jobs in DLQ')
  .action(() => {
    const jobs = dlqService.listDlq();
    if (jobs.length === 0) {
      console.log('DLQ is empty.');
      return;
    }

    console.table(jobs.map(job => ({
      ID: job.id,
      Command: job.command,
      Error: job.error ? (job.error.length > 30 ? job.error.substring(0, 30) + '...' : job.error) : 'Unknown',
      DeadAt: new Date(job.updated_at).toLocaleString()
    })));
  });

dlqCmd
  .command('retry <jobId>')
  .description('Retry a job from DLQ')
  .action((jobId) => {
    const success = dlqService.retryDlq(jobId);
    if (success) {
      console.log(`Job ${jobId} successfully recovered from DLQ and set to pending.`);
    } else {
      console.log(`Failed to recover job ${jobId}. Ensure it exists and is in the DLQ.`);
    }
  });

module.exports = dlqCmd;
