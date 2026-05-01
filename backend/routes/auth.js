const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db/database');
const { signToken, authRequired } = require('../middleware/auth');

const router = express.Router();

// Register
router.post('/register', (req, res) => {
    const { name, email, password, college, phone } = req.body || {};
    if (!name || !email || !password)
        return res.status(400).json({ error: 'name, email, password are required' });

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const hash = bcrypt.hashSync(password, 10);
    const info = db.prepare(
        'INSERT INTO users (name, email, password, college, phone) VALUES (?, ?, ?, ?, ?)'
    ).run(name, email, hash, college || null, phone || null);

    const user = { id: info.lastInsertRowid, name, email, role: 'user' };
    const token = signToken(user);
    res.json({ token, user });
});

// Login
router.post('/login', (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password)
        return res.status(400).json({ error: 'email and password are required' });

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    if (!bcrypt.compareSync(password, user.password))
        return res.status(401).json({ error: 'Invalid credentials' });

    const payload = { id: user.id, name: user.name, email: user.email, role: user.role };
    const token = signToken(payload);
    res.json({ token, user: payload });
});

// Me
router.get('/me', authRequired, (req, res) => {
    const u = db.prepare('SELECT id, name, email, role, college, phone, created_at FROM users WHERE id = ?')
        .get(req.user.id);
    res.json(u);
});

module.exports = router;
