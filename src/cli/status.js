const { Command } = require('commander');
const queueService = require('../services/queueService');
const fs = require('fs');
const path = require('path');

const statusCmd = new Command('status')
  .description('Show queue status')
  .action(() => {
    const status = queueService.getStatus();
    
    console.log('--- Queue Status ---');
    console.log(`Pending Jobs:    ${status.pending}`);
    console.log(`Processing Jobs: ${status.processing}`);
    console.log(`Completed Jobs:  ${status.completed}`);
    console.log(`Failed Jobs:     ${status.failed}`);
    console.log(`Dead Jobs:       ${status.dead}`);
    
    const pidFile = path.resolve(process.cwd(), 'workers.pid');
    const running = fs.existsSync(pidFile) ? 'Yes' : 'No';
    console.log(`Running Workers: ${running}`);
  });

module.exports = statusCmd;
