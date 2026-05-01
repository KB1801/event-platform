// Nodemailer wrapper — falls back to console logging if SMTP not configured
const nodemailer = require('nodemailer');

let transporter = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
}

async function sendMail({ to, subject, html, attachments }) {
    const from = process.env.SMTP_FROM || 'Event Platform <no-reply@eventplatform.local>';
    if (!transporter) {
        console.log('\n📧 [MOCK EMAIL] (SMTP not configured)');
        console.log(`   To:      ${to}`);
        console.log(`   Subject: ${subject}`);
        console.log(`   Body:    ${html.replace(/<[^>]+>/g, '').slice(0, 200)}...`);
        if (attachments) console.log(`   Attachments: ${attachments.map((a) => a.filename).join(', ')}`);
        return { mocked: true };
    }
    return transporter.sendMail({ from, to, subject, html, attachments });
}

module.exports = { sendMail };
