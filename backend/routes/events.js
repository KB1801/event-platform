const express = require('express');
const db = require('../db/database');
const { authRequired, adminOnly } = require('../middleware/auth');

const router = express.Router();

// Public — list all events (with optional filters)
router.get('/', (req, res) => {
    const { category, q, status } = req.query;
    let sql = `
        SELECT e.*,
               (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) AS registered_count
        FROM events e
        WHERE 1=1
    `;
    const params = [];
    if (category) { sql += ' AND category = ?'; params.push(category); }
    if (status)   { sql += ' AND status = ?';   params.push(status); }
    if (q)        { sql += ' AND (title LIKE ? OR description LIKE ?)'; params.push(`%${q}%`, `%${q}%`); }
    sql += ' ORDER BY start_time ASC';
    res.json(db.prepare(sql).all(...params));
});

// Public — single event
router.get('/:id', (req, res) => {
    const event = db.prepare(`
        SELECT e.*,
               (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) AS registered_count
        FROM events e WHERE e.id = ?
    `).get(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json(event);
});

// Admin — create
router.post('/', authRequired, adminOnly, (req, res) => {
    const { title, description, category, venue, start_time, end_time, capacity, banner_url, organizer } = req.body || {};
    if (!title || !start_time)
        return res.status(400).json({ error: 'title and start_time are required' });
    const info = db.prepare(`
        INSERT INTO events (title, description, category, venue, start_time, end_time, capacity, banner_url, organizer, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(title, description || '', category || 'fest', venue || '', start_time, end_time || null,
           capacity || 100, banner_url || null, organizer || '', req.user.id);
    res.json({ id: info.lastInsertRowid, success: true });
});

// Admin — update
router.put('/:id', authRequired, adminOnly, (req, res) => {
    const fields = ['title', 'description', 'category', 'venue', 'start_time', 'end_time',
                    'capacity', 'banner_url', 'organizer', 'status'];
    const updates = [];
    const params = [];
    fields.forEach((f) => {
        if (req.body[f] !== undefined) { updates.push(`${f} = ?`); params.push(req.body[f]); }
    });
    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
    params.push(req.params.id);
    db.prepare(`UPDATE events SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    res.json({ success: true });
});

// Admin — delete
router.delete('/:id', authRequired, adminOnly, (req, res) => {
    db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id);
    res.json({ success: true });
});

module.exports = router;
