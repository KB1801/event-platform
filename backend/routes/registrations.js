const express = require('express');
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/database');
const { authRequired, adminOnly } = require('../middleware/auth');
const { sendMail } = require('../utils/mailer');
const { generateCertificate } = require('../utils/certificate');

const router = express.Router();

// Register for an event
router.post('/:eventId', authRequired, async (req, res) => {
    const eventId = Number(req.params.eventId);
    const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    if (event.status !== 'open') return res.status(400).json({ error: 'Registrations are closed' });

    const already = db.prepare(
        'SELECT * FROM registrations WHERE user_id = ? AND event_id = ?'
    ).get(req.user.id, eventId);
    if (already) return res.status(409).json({ error: 'Already registered', registration: already });

    const count = db.prepare('SELECT COUNT(*) as c FROM registrations WHERE event_id = ?')
        .get(eventId).c;
    if (count >= event.capacity)
        return res.status(400).json({ error: 'Event is full' });

    const ticketCode = `TKT-${uuidv4().slice(0, 8).toUpperCase()}`;
    const info = db.prepare(
        'INSERT INTO registrations (user_id, event_id, ticket_code) VALUES (?, ?, ?)'
    ).run(req.user.id, eventId, ticketCode);

    const qrPayload = JSON.stringify({ ticket: ticketCode, event: eventId, user: req.user.id });
    const qrDataURL = await QRCode.toDataURL(qrPayload);

    // Send confirmation email
    try {
        const html = `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;border:1px solid #ddd;border-radius:8px;">
                <h2 style="color:#1e3a8a;">🎉 Registration Confirmed</h2>
                <p>Hi <b>${req.user.name}</b>,</p>
                <p>You're registered for <b>${event.title}</b>.</p>
                <ul>
                    <li><b>Date:</b> ${event.start_time}</li>
                    <li><b>Venue:</b> ${event.venue}</li>
                    <li><b>Ticket:</b> <code>${ticketCode}</code></li>
                </ul>
                <p>Show this QR code at entry:</p>
                <img src="${qrDataURL}" style="width:200px;height:200px;" />
                <p style="color:#6b7280;font-size:12px;">— Event Platform</p>
            </div>`;
        await sendMail({
            to: req.user.email,
            subject: `✅ Registered: ${event.title}`,
            html
        });
    } catch (e) {
        console.error('Email send failed:', e.message);
    }

    res.json({
        id: info.lastInsertRowid,
        ticket_code: ticketCode,
        qr: qrDataURL,
        event
    });
});

// My registrations
router.get('/me/list', authRequired, (req, res) => {
    const rows = db.prepare(`
        SELECT r.*, e.title, e.venue, e.start_time, e.end_time, e.category, e.banner_url, e.status as event_status
        FROM registrations r
        JOIN events e ON e.id = r.event_id
        WHERE r.user_id = ?
        ORDER BY e.start_time DESC
    `).all(req.user.id);
    res.json(rows);
});

// Get my QR for a registration
router.get('/:regId/qr', authRequired, async (req, res) => {
    const reg = db.prepare('SELECT * FROM registrations WHERE id = ?').get(req.params.regId);
    if (!reg) return res.status(404).json({ error: 'Not found' });
    if (reg.user_id !== req.user.id && req.user.role !== 'admin')
        return res.status(403).json({ error: 'Forbidden' });
    const payload = JSON.stringify({ ticket: reg.ticket_code, event: reg.event_id, user: reg.user_id });
    const qr = await QRCode.toDataURL(payload);
    res.json({ qr, ticket_code: reg.ticket_code });
});

// Admin — verify ticket (QR scan check-in)
router.post('/checkin', authRequired, adminOnly, (req, res) => {
    const { ticket_code } = req.body || {};
    if (!ticket_code) return res.status(400).json({ error: 'ticket_code required' });
    const reg = db.prepare(`
        SELECT r.*, u.name as user_name, u.email, e.title as event_title
        FROM registrations r
        JOIN users u ON u.id = r.user_id
        JOIN events e ON e.id = r.event_id
        WHERE r.ticket_code = ?
    `).get(ticket_code);
    if (!reg) return res.status(404).json({ error: 'Invalid ticket' });
    if (reg.checked_in)
        return res.json({ status: 'already', registration: reg, message: 'Already checked in' });
    db.prepare('UPDATE registrations SET checked_in = 1, checked_in_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(reg.id);
    reg.checked_in = 1;
    res.json({ status: 'success', registration: reg, message: 'Check-in successful' });
});

// Download certificate (only after check-in OR after event is over)
router.get('/:regId/certificate', authRequired, async (req, res) => {
    const reg = db.prepare(`
        SELECT r.*, u.name as user_name, u.email, e.title as event_title, e.start_time
        FROM registrations r
        JOIN users u ON u.id = r.user_id
        JOIN events e ON e.id = r.event_id
        WHERE r.id = ?
    `).get(req.params.regId);
    if (!reg) return res.status(404).json({ error: 'Not found' });
    if (reg.user_id !== req.user.id && req.user.role !== 'admin')
        return res.status(403).json({ error: 'Forbidden' });
    if (!reg.checked_in)
        return res.status(400).json({ error: 'Certificate available only after attendance is verified' });

    const pdf = await generateCertificate({
        name: reg.user_name,
        eventTitle: reg.event_title,
        eventDate: new Date(reg.start_time).toDateString(),
        ticketCode: reg.ticket_code
    });
    db.prepare('UPDATE registrations SET certificate_issued = 1 WHERE id = ?').run(reg.id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="certificate-${reg.ticket_code}.pdf"`);
    res.send(pdf);
});

module.exports = router;
