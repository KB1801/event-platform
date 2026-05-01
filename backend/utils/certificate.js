// Generate a participant certificate PDF using pdfkit
const PDFDocument = require('pdfkit');

function generateCertificate({ name, eventTitle, eventDate, ticketCode }) {
    return new Promise((resolve) => {
        const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0 });
        const buffers = [];
        doc.on('data', (b) => buffers.push(b));
        doc.on('end', () => resolve(Buffer.concat(buffers)));

        const W = doc.page.width;
        const H = doc.page.height;

        // Background
        doc.rect(0, 0, W, H).fill('#fefcf7');

        // Decorative borders
        doc.lineWidth(8).strokeColor('#1e3a8a').rect(20, 20, W - 40, H - 40).stroke();
        doc.lineWidth(2).strokeColor('#fbbf24').rect(36, 36, W - 72, H - 72).stroke();

        // Top ribbon
        doc.fillColor('#1e3a8a')
            .font('Helvetica-Bold').fontSize(14)
            .text('EVENT MANAGEMENT PLATFORM', 0, 70, { align: 'center', width: W });

        // Title
        doc.fillColor('#111827')
            .font('Helvetica-Bold').fontSize(46)
            .text('Certificate of Participation', 0, 110, { align: 'center', width: W });

        // Subtitle
        doc.fillColor('#6b7280').font('Helvetica').fontSize(14)
            .text('This is to certify that', 0, 195, { align: 'center', width: W });

        // Recipient name
        doc.fillColor('#1e3a8a').font('Helvetica-Bold').fontSize(38)
            .text(name, 0, 225, { align: 'center', width: W });

        // Underline under name
        const nameWidth = Math.min(500, W * 0.6);
        doc.moveTo((W - nameWidth) / 2, 280).lineTo((W + nameWidth) / 2, 280)
            .strokeColor('#fbbf24').lineWidth(2).stroke();

        // Body
        doc.fillColor('#374151').font('Helvetica').fontSize(14)
            .text('has successfully participated in', 0, 300, { align: 'center', width: W });

        doc.fillColor('#111827').font('Helvetica-Bold').fontSize(24)
            .text(eventTitle, 0, 325, { align: 'center', width: W });

        doc.fillColor('#6b7280').font('Helvetica').fontSize(13)
            .text(`held on ${eventDate}`, 0, 365, { align: 'center', width: W });

        // Footer signatures area
        doc.fillColor('#374151').font('Helvetica').fontSize(11);
        // Left
        doc.moveTo(120, H - 110).lineTo(290, H - 110).strokeColor('#9ca3af').lineWidth(1).stroke();
        doc.text('Event Organizer', 120, H - 105, { width: 170, align: 'center' });
        // Right
        doc.moveTo(W - 290, H - 110).lineTo(W - 120, H - 110).strokeColor('#9ca3af').stroke();
        doc.text('Platform Director', W - 290, H - 105, { width: 170, align: 'center' });

        // Verification code
        doc.fillColor('#9ca3af').fontSize(9)
            .text(`Verification: ${ticketCode}`, 0, H - 50, { align: 'center', width: W });

        doc.end();
    });
}

module.exports = { generateCertificate };
