const express = require('express');
const db = require('../db/database');
const { authRequired, adminOnly } = require('../middleware/auth');

const router = express.Router();

// Dashboard analytics
router.get('/analytics', authRequired, adminOnly, (req, res) => {
    const totalEvents = db.prepare('SELECT COUNT(*) AS c FROM events').get().c;
    const totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users WHERE role = "user"').get().c;
    const totalRegs = db.prepare('SELECT COUNT(*) AS c FROM registrations').get().c;
    const totalCheckins = db.prepare('SELECT COUNT(*) AS c FROM registrations WHERE checked_in = 1').get().c;

    const byCategory = db.prepare(`
        SELECT category, COUNT(*) as count FROM events GROUP BY category
    `).all();

    const topEvents = db.prepare(`
        SELECT e.id, e.title, e.capacity,
               (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) as registered,
               (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id AND r.checked_in = 1) as attended
        FROM events e
        ORDER BY registered DESC
        LIMIT 10
    `).all();

    const recentRegs = db.prepare(`
        SELECT r.id, r.ticket_code, r.checked_in, r.created_at,
               u.name as user_name, u.email,
               e.title as event_title
        FROM registrations r
        JOIN users u ON u.id = r.user_id
        JOIN events e ON e.id = r.event_id
        ORDER BY r.created_at DESC
        LIMIT 15
    `).all();

    // Daily registrations for chart (last 14 days)
    const trend = db.prepare(`
        SELECT DATE(created_at) AS day, COUNT(*) AS count
        FROM registrations
        WHERE created_at >= DATE('now', '-14 days')
        GROUP BY DATE(created_at)
        ORDER BY day ASC
    `).all();

    res.json({
        totals: {
            events: totalEvents,
            users: totalUsers,
            registrations: totalRegs,
            checkins: totalCheckins,
            attendance_rate: totalRegs ? Math.round((totalCheckins / totalRegs) * 100) : 0
        },
        byCategory,
        topEvents,
        recentRegs,
        trend
    });
});

// All registrations for an event
router.get('/events/:id/registrations', authRequired, adminOnly, (req, res) => {
    const rows = db.prepare(`
        SELECT r.id, r.ticket_code, r.checked_in, r.checked_in_at, r.created_at,
               u.name as user_name, u.email, u.college, u.phone
        FROM registrations r
        JOIN users u ON u.id = r.user_id
        WHERE r.event_id = ?
        ORDER BY r.created_at DESC
    `).all(req.params.id);
    res.json(rows);
});

// All users (admin)
router.get('/users', authRequired, adminOnly, (req, res) => {
    const rows = db.prepare(`
        SELECT id, name, email, role, college, phone, created_at,
               (SELECT COUNT(*) FROM registrations r WHERE r.user_id = users.id) as reg_count
        FROM users ORDER BY created_at DESC
    `).all();
    res.json(rows);
});

// Reminders — schedule a reminder for an event
router.post('/reminders', authRequired, adminOnly, (req, res) => {
    const { event_id, remind_at, message } = req.body || {};
    if (!event_id || !remind_at)
        return res.status(400).json({ error: 'event_id and remind_at required' });
    const info = db.prepare(
        'INSERT INTO reminders (event_id, remind_at, message) VALUES (?, ?, ?)'
    ).run(event_id, remind_at, message || null);
    res.json({ id: info.lastInsertRowid, success: true });
});

router.get('/reminders', authRequired, adminOnly, (req, res) => {
    const rows = db.prepare(`
        SELECT rm.*, e.title as event_title
        FROM reminders rm JOIN events e ON e.id = rm.event_id
        ORDER BY rm.remind_at ASC
    `).all();
    res.json(rows);
});

router.delete('/reminders/:id', authRequired, adminOnly, (req, res) => {
    db.prepare('DELETE FROM reminders WHERE id = ?').run(req.params.id);
    res.json({ success: true });
});

module.exports = router;
