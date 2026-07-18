# QueueCTL - Background Job Manager

🎥 **[Watch the Working CLI Demo Video Here](https://www.loom.com/share/d223f47e4ac646bcabfa4fa78cb709cd)**

QueueCTL is a robust, production-grade CLI application for managing background jobs in Node.js. It features a persistent SQLite-backed queue, multiple parallel workers, exponential backoff retries, a Dead Letter Queue (DLQ), atomic locking, and graceful shutdowns.

## Features
- **Job Enqueueing**: Simple CLI to enqueue shell commands as jobs.
- **Background Workers**: Run multiple workers concurrently.
- **SQLite Storage**: Persistent job storage with `better-sqlite3` and WAL mode for high concurrency.
- **Atomic Locking**: Jobs are securely locked using database transactions so no two workers process the same job.
- **Retry Mechanism**: Exponential backoff strategy for failed jobs.
- **Dead Letter Queue (DLQ)**: Jobs exceeding max retries are moved to a DLQ for manual inspection and recovery.
- **Graceful Shutdown**: Properly handles `SIGINT` and `SIGTERM` signals to finish processing the current job before exiting.
- **Comprehensive Logging**: Using Winston to log execution, errors, and system events.

## Architecture

QueueCTL is designed using Clean Architecture principles, separating the CLI interface from the business logic (services). It utilizes a single SQLite database as both the storage mechanism and the queue broker.

### Folder Structure
```
queuectl/
├── src/
│   ├── cli/             # Commander.js CLI commands definition
│   ├── database/        # SQLite connection and schema definitions
│   ├── models/          # Job data models
│   ├── services/        # Core business logic (Queue, Worker, DLQ, Retry)
│   ├── utils/           # Helper functions (Execution, Logging, Locking)
│   ├── workers/         # Background worker implementation
│   └── index.js         # Entry point
├── tests/               # Jest test cases
├── logs/                # Winston generated logs
├── database.sqlite      # SQLite Database (Auto-generated)
├── config.json          # Configuration parameters
└── package.json         # Dependencies and scripts
```

## Installation & Setup

1. **Clone the repository**:
   ```bash
   git clone <repo-url>
   cd queuectl
   ```

2. **Install dependencies**:
   Ensure you have Node.js version >= 22.
   ```bash
   npm install
   ```

3. **Run the CLI**:
   You can either use `npm start -- <command>` or run the tool locally.
   ```bash
   npm start -- --help
   ```

## CLI Usage

### Enqueue Jobs
Enqueue a new background job with a JSON payload.
```bash
npm start -- enqueue '{"id":"job1","command":"echo Hello World"}'
npm start -- enqueue '{"id":"job2","command":"sleep 2"}'
npm start -- enqueue '{"command":"ls -la"}' # Auto-generates ID
```

### Worker Management
Start workers to process the queue in the background.
```bash
npm start -- worker start --count 3
```

Stop running workers gracefully.
```bash
npm start -- worker stop
```

### View Status & List Jobs
Check the current state of the queue and the workers.
```bash
npm start -- status
```

List all jobs or filter by state.
```bash
npm start -- list
npm start -- list --state pending
npm start -- list --state completed
```

### Dead Letter Queue (DLQ)
List dead jobs that failed repeatedly.
```bash
npm start -- dlq list
```

Retry a specific job from the DLQ (resets attempts and moves it back to pending).
```bash
npm start -- dlq retry <jobId>
```

### Configuration
Update the retry policy and polling behavior dynamically.
```bash
npm start -- config show
npm start -- config set max-retries 5
npm start -- config set backoff-base 3
```

## Job Lifecycle
1. **Pending**: A job is created and awaits a worker.
2. **Processing**: A worker locks the job and executes the command.
3. **Completed**: Command executes successfully.
4. **Failed (Retry)**: Command fails, and the job goes back to pending with an incremented attempt count and a scheduled `next_retry_at` using exponential backoff (e.g. `base ^ attempts`).
5. **Dead (DLQ)**: The job has failed beyond the `max_retries` threshold and requires manual intervention.

## Testing
Unit tests are written using Jest.
```bash
npm test
```

## Design Decisions & Trade-offs
- **SQLite over Redis/RabbitMQ**: SQLite was chosen to make the system self-contained without needing external services while providing atomic transactions. Using WAL mode enables high read/write concurrency.
- **File-based PID for worker management**: Given this is a local CLI tool, managing worker processes via a `.pid` file is simple and effective. A more robust production system might use PM2 or Docker.
- **child_process.exec**: Used for command execution for simplicity. `spawn` could be used for extremely large command outputs or interactive commands.

## Future Improvements
- Add a Web UI for visual queue management.
- Implement job timeouts.
- Add cron-like scheduling for recurring jobs.
- Enable clustering or distributed locking for multi-machine scaling.
