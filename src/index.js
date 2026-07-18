#!/usr/bin/env node

const { Command } = require('commander');
const enqueueCmd = require('./cli/enqueue');
const workerCmd = require('./cli/worker');
const statusCmd = require('./cli/status');
const listCmd = require('./cli/list');
const dlqCmd = require('./cli/dlq');
const configCmd = require('./cli/config');
const dashboardCmd = require('./cli/dashboard');

const program = new Command();

program
  .name('queuectl')
  .description('CLI tool for background job management')
  .version('1.0.0');

program.addCommand(enqueueCmd);
program.addCommand(workerCmd);
program.addCommand(statusCmd);
program.addCommand(listCmd);
program.addCommand(dlqCmd);
program.addCommand(configCmd);
program.addCommand(dashboardCmd);

program.parse(process.argv);
