const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Create initial table tailored to MyFile items (documents/messages)
db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    sender TEXT DEFAULT 'EMP-001',
    recipient TEXT DEFAULT 'EMP-102',
    status TEXT DEFAULT 'new',
    folder TEXT DEFAULT 'Inbox',
    body TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Seed 2 sample rows if the table is empty
const countRow = db.prepare('SELECT COUNT(*) AS count FROM items').get();
if (countRow.count === 0) {
  const insert = db.prepare(`
    INSERT INTO items (title, sender, recipient, status, folder, body)
    VALUES (@title, @sender, @recipient, @status, @folder, @body)
  `);

  insert.run({
    title: 'Q4 Company Policy & Security Guidelines.pdf',
    sender: 'EMP-001',
    recipient: 'EMP-102',
    status: 'new',
    folder: 'Inbox',
    body: 'Please review the updated Q4 company security and document-sharing guidelines.'
  });

  insert.run({
    title: 'Annual Engineering Roadmap 2027.docx',
    sender: 'EMP-102',
    recipient: 'EMP-001',
    status: 'pending',
    folder: 'Inbox',
    body: 'Draft roadmap ready for executive review and sign-off.'
  });
}

module.exports = db;
