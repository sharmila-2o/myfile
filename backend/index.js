const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Get all items ordered by newest first
app.get('/api/items', (req, res) => {
  const items = db.prepare('SELECT * FROM items ORDER BY id DESC').all();
  res.json(items);
});

// Create a new item
app.post('/api/items', (req, res) => {
  const { title, sender, recipient, status, folder, body } = req.body || {};

  if (!title || typeof title !== 'string' || title.trim() === '') {
    return res.status(400).json({ error: 'title is required and must be a non-empty string' });
  }

  const stmt = db.prepare(`
    INSERT INTO items (title, sender, recipient, status, folder, body)
    VALUES (@title, @sender, @recipient, @status, @folder, @body)
  `);

  const info = stmt.run({
    title: title.trim(),
    sender: sender || 'EMP-001',
    recipient: recipient || 'EMP-102',
    status: status || 'new',
    folder: folder || 'Inbox',
    body: body || ''
  });

  const created = db.prepare('SELECT * FROM items WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(created);
});

// Delete an item by ID
app.delete('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid item id' });
  }

  const info = db.prepare('DELETE FROM items WHERE id = ?').run(id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Item not found' });
  }

  res.json({ deleted: true, id });
});

app.listen(PORT, () => {
  console.log(`MyFile backend listening on http://localhost:${PORT}`);
});
