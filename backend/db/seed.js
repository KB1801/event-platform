// Seed script — creates default admin and a few sample events
const db = require('./database');
const bcrypt = require('bcryptjs');

function seed() {
    // Admin
    const adminEmail = 'admin@event.local';
    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
    if (!exists) {
        const hash = bcrypt.hashSync('admin123', 10);
        db.prepare(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)'
        ).run('Platform Admin', adminEmail, hash, 'admin');
        console.log('✅ Created admin: admin@event.local / admin123');
    }

    // Demo user
    const userEmail = 'student@event.local';
    if (!db.prepare('SELECT id FROM users WHERE email = ?').get(userEmail)) {
        const hash = bcrypt.hashSync('student123', 10);
        db.prepare(
            'INSERT INTO users (name, email, password, role, college) VALUES (?, ?, ?, ?, ?)'
        ).run('Demo Student', userEmail, hash, 'user', 'XYZ College of Engineering');
        console.log('✅ Created student: student@event.local / student123');
    }

    // Sample events
    const sample = [
        {
            title: 'TechFest 2026 — Annual College Fest',
            description: 'Three days of competitions, cultural shows, music nights and tech exhibitions.',
            category: 'fest',
            venue: 'Main Auditorium',
            start_time: '2026-05-20 09:00:00',
            end_time: '2026-05-22 21:00:00',
            capacity: 500,
            organizer: 'Student Council'
        },
        {
            title: 'AI/ML Hands-on Workshop',
            description: 'Build your first ML model with Python. Beginners welcome.',
            category: 'workshop',
            venue: 'Lab Block B-204',
            start_time: '2026-05-10 10:00:00',
            end_time: '2026-05-10 16:00:00',
            capacity: 60,
            organizer: 'CS Department'
        },
        {
            title: 'HackInTime — 24h Hackathon',
            description: 'Solve real-world problems in 24 hours. Cash prizes worth ₹50,000.',
            category: 'hackathon',
            venue: 'Innovation Center',
            start_time: '2026-05-15 09:00:00',
            end_time: '2026-05-16 09:00:00',
            capacity: 150,
            organizer: 'IEEE Student Chapter'
        },
        {
            title: 'Career Talk: Life After Graduation',
            description: 'Senior alumni share their experiences and career roadmaps.',
            category: 'seminar',
            venue: 'Seminar Hall 1',
            start_time: '2026-05-05 15:00:00',
            end_time: '2026-05-05 17:00:00',
            capacity: 200,
            organizer: 'Alumni Cell'
        }
    ];

    const insert = db.prepare(`
        INSERT INTO events (title, description, category, venue, start_time, end_time, capacity, organizer, created_by)
        VALUES (@title, @description, @category, @venue, @start_time, @end_time, @capacity, @organizer, 1)
    `);

    const count = db.prepare('SELECT COUNT(*) as c FROM events').get().c;
    if (count === 0) {
        sample.forEach((e) => insert.run(e));
        console.log(`✅ Inserted ${sample.length} sample events`);
    } else {
        console.log(`ℹ️  Events table already has ${count} rows — skipping seed events`);
    }

    console.log('🌱 Seed complete.');
}

seed();
process.exit(0);
