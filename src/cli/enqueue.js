const { Command } = require('commander');
const queueService = require('../services/queueService');

const enqueueCmd = new Command('enqueue')
  .description('Enqueue a new job')
  .argument('<jobData>', 'JSON string representing job data (e.g., \'{"id":"job1","command":"echo Hello"}\')')
  .action((jobDataStr) => {
    try {
      const data = JSON.parse(jobDataStr);
      if (!data.command) {
        console.error('Error: "command" is required in job data.');
        process.exit(1);
      }
      const job = queueService.enqueue(data);
      console.log(`Job enqueued successfully. ID: ${job.id}`);
    } catch (err) {
      console.error('Error parsing job data:', err.message);
      process.exit(1);
    }
  });

module.exports = enqueueCmd;
