// Cron job that runs every minute to send pending reminders
const cron = require('node-cron');
const db = require('../db/database');
const { sendMail } = require('./mailer');

function startReminderJob() {
    // Every minute
    cron.schedule('* * * * *', async () => {
        const due = db.prepare(`
            SELECT rm.*, e.title as event_title, e.venue, e.start_time
            FROM reminders rm
            JOIN events e ON e.id = rm.event_id
            WHERE rm.sent = 0 AND DATETIME(rm.remind_at) <= DATETIME('now')
        `).all();

        for (const r of due) {
            const recipients = db.prepare(`
                SELECT u.email, u.name FROM registrations reg
                JOIN users u ON u.id = reg.user_id
                WHERE reg.event_id = ?
            `).all(r.event_id);

            console.log(`⏰ Sending reminder for "${r.event_title}" to ${recipients.length} users`);

            for (const u of recipients) {
                const html = `
                    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;">
                        <h2 style="color:#1e3a8a;">🔔 Reminder: ${r.event_title}</h2>
                        <p>Hi <b>${u.name}</b>,</p>
                        <p>${r.message || `This is a friendly reminder for your upcoming event.`}</p>
                        <ul>
                            <li><b>When:</b> ${r.start_time}</li>
                            <li><b>Where:</b> ${r.venue}</li>
                        </ul>
                        <p>See you there! 🎉</p>
                    </div>`;
                try {
                    await sendMail({ to: u.email, subject: `🔔 Reminder: ${r.event_title}`, html });
                } catch (e) {
                    console.error('Reminder email failed:', e.message);
                }
            }
            db.prepare('UPDATE reminders SET sent = 1 WHERE id = ?').run(r.id);
        }
    });
    console.log('⏲️  Reminder cron job started (runs every minute)');
}

module.exports = { startReminderJob };
