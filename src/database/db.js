const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const dbPath = path.resolve(process.cwd(), 'database.sqlite');
const db = new DatabaseSync(dbPath);

const schemaPath = path.join(__dirname, 'schema.sql');
const schema = fs.readFileSync(schemaPath, 'utf-8');
db.exec(schema);

// Use WAL mode for better concurrency support
db.exec('PRAGMA journal_mode = WAL');

// Ensure timeout column exists
try {
  db.exec('ALTER TABLE jobs ADD COLUMN timeout INTEGER');
} catch (e) {
  // Column already exists
}

module.exports = db;
