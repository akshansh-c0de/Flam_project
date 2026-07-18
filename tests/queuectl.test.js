const fs = require('fs');
const path = require('path');

// Set env for testing before importing anything else
process.env.NODE_ENV = 'test';

const db = require('../src/database/db');
const queueService = require('../src/services/queueService');
const workerService = require('../src/services/workerService');
const dlqService = require('../src/services/dlqService');
const configService = require('../src/services/configService');

beforeEach(() => {
  // Clear the jobs table before each test
  db.prepare('DELETE FROM jobs').run();
  // Reset configuration to default for test isolation
  configService.setConfig('max-retries', 3);
  configService.setConfig('backoff-base', 2);
  configService.setConfig('polling-interval', 1000);
});

afterAll(() => {
  // Clean up config file created/modified during tests
  const configPath = path.resolve(process.cwd(), 'config.json');
  if (fs.existsSync(configPath)) {
    try {
      fs.unlinkSync(configPath);
    } catch (e) {}
  }
});

describe('QueueCTL System Tests', () => {
  test('should enqueue a job properly', () => {
    const job = queueService.enqueue({ id: 'test1', command: 'echo "Hello"' });
    expect(job.id).toBe('test1');
    expect(job.command).toBe('echo "Hello"');
    
    const dbJob = queueService.getJob('test1');
    expect(dbJob.state).toBe('pending');
  });

  test('should fetch and lock the next pending job', () => {
    queueService.enqueue({ id: 'test2', command: 'echo "Test"' });
    const job = workerService.getNextJob();
    
    expect(job).not.toBeNull();
    expect(job.id).toBe('test2');
  });

  test('should process a job and mark as completed', async () => {
    queueService.enqueue({ id: 'test3', command: 'echo "Success"' });
    const job = workerService.getNextJob();
    
    await workerService.processJob(job);
    
    const updatedJob = queueService.getJob('test3');
    expect(updatedJob.state).toBe('completed');
  });

  test('should fail a job and increment attempts', async () => {
    queueService.enqueue({ id: 'test4', command: 'exit 1' });
    const job = workerService.getNextJob();
    
    await workerService.processJob(job);
    
    const updatedJob = queueService.getJob('test4');
    expect(updatedJob.state).toBe('pending'); // Retried
    expect(updatedJob.attempts).toBe(1);
    expect(updatedJob.next_retry_at).not.toBeNull();
  });

  test('should move job to DLQ after max retries', async () => {
    configService.setConfig('max-retries', '1');
    queueService.enqueue({ id: 'test5', command: 'exit 1' });
    
    const job = workerService.getNextJob();
    await workerService.processJob(job);
    
    const updatedJob = queueService.getJob('test5');
    expect(updatedJob.state).toBe('dead');
    
    const dlqJobs = dlqService.listDlq();
    expect(dlqJobs.length).toBe(1);
    expect(dlqJobs[0].id).toBe('test5');
  });
  
  test('should retry job from DLQ', async () => {
    queueService.enqueue({ id: 'test6', command: 'exit 1' });
    dlqService.moveToDlq('test6', 'Test error');
    
    const dbJob = queueService.getJob('test6');
    expect(dbJob.state).toBe('dead');
    
    const result = dlqService.retryDlq('test6');
    expect(result).toBe(true);
    
    const recoveredJob = queueService.getJob('test6');
    expect(recoveredJob.state).toBe('pending');
    expect(recoveredJob.attempts).toBe(0);
  });

  test('should process jobs in priority order', () => {
    queueService.enqueue({ id: 'low-priority', command: 'echo "low"', priority: 1 });
    queueService.enqueue({ id: 'high-priority', command: 'echo "high"', priority: 10 });
    queueService.enqueue({ id: 'medium-priority', command: 'echo "med"', priority: 5 });

    const firstJob = workerService.getNextJob();
    expect(firstJob.id).toBe('high-priority');

    // Lock the high-priority job to simulate it being processed
    workerService.processJob(firstJob);

    const secondJob = workerService.getNextJob();
    expect(secondJob.id).toBe('medium-priority');
  });

  test('should not pick up scheduled jobs before their time', () => {
    // Scheduled 1 hour in the future
    queueService.enqueue({ id: 'future-job', command: 'echo "future"', run_at: Date.now() + 3600000 });
    // Scheduled 5 seconds ago
    queueService.enqueue({ id: 'past-job', command: 'echo "past"', run_at: Date.now() - 5000 });

    const job = workerService.getNextJob();
    expect(job).not.toBeNull();
    expect(job.id).toBe('past-job');
  });

  test('should respect per-job max_retries override', async () => {
    // Overriding max_retries to 2 for this job, whereas global is 3
    queueService.enqueue({ id: 'custom-retry-job', command: 'exit 1', max_retries: 2 });

    // First attempt
    let job = workerService.getNextJob();
    await workerService.processJob(job);
    let dbJob = queueService.getJob('custom-retry-job');
    expect(dbJob.state).toBe('pending');
    expect(dbJob.attempts).toBe(1);

    // Set next_retry_at to NULL to simulate retry delay elapsed
    db.prepare("UPDATE jobs SET next_retry_at = NULL WHERE id = 'custom-retry-job'").run();

    // Second attempt
    job = workerService.getNextJob();
    await workerService.processJob(job);
    dbJob = queueService.getJob('custom-retry-job');
    // Should be dead since max_retries is 2
    expect(dbJob.state).toBe('dead');
  });

  test('should fail a job if it exceeds its timeout limit', async () => {
    // Enqueue a job that takes 10s to run but has a 200ms timeout
    queueService.enqueue({
      id: 'timeout-job',
      command: 'node -e "setTimeout(() => {}, 10000)"',
      timeout: 200
    });

    const job = workerService.getNextJob();
    expect(job).not.toBeNull();
    
    await workerService.processJob(job);

    const dbJob = queueService.getJob('timeout-job');
    expect(dbJob.state).toBe('pending');
    expect(dbJob.attempts).toBe(1);
    expect(dbJob.error).not.toBeNull();
  });
});
