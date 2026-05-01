# 🎟️ EventHub — Event Management Platform

A complete portal for **college fests, workshops, hackathons, and seminars** with online registration, QR-based ticket entry, admin analytics, auto-generated participant certificates, email notifications and scheduled reminders.

## ✨ Features

- 📋 **Event listing & details** with category filters, search and live capacity
- 🔐 **User registration & login** (JWT auth, bcrypt password hashing, role-based access)
- 🎫 **QR-based ticket entry** — every registration generates a unique QR ticket; admin scanner checks-in attendees via webcam or manual code
- 🏆 **Auto-generated certificates** — PDF certificate generated post-attendance using PDFKit
- 📧 **Email notifications** — confirmation email with QR ticket on registration (Nodemailer; falls back to console log if SMTP unset)
- 🔔 **Scheduled reminders** — admins schedule reminder broadcasts; cron job dispatches them on time
- 📊 **Admin analytics dashboard** — KPIs, registration trend chart, category breakdown, top events, recent activity
- 🛠️ **Admin event management** — full CRUD for events, plus reminder scheduling

## 🧱 Tech Stack

| Layer    | Stack                                          |
|----------|------------------------------------------------|
| Frontend | HTML5, CSS3, Vanilla JS, Chart.js, html5-qrcode |
| Backend  | Node.js, Express                                |
| Database | SQLite (`better-sqlite3`)                       |
| Auth     | JWT + bcryptjs                                  |
| PDF      | PDFKit                                          |
| Email    | Nodemailer                                      |
| QR       | qrcode (server) + html5-qrcode (browser)        |
| Cron     | node-cron                                       |

## 🚀 Quick Start

```bash
# 1. Install dependencies
cd backend
npm install

# 2. (Optional) Configure email
cp .env.example .env
# edit .env to add SMTP credentials. Without them, emails just log to the console.

# 3. Seed database with sample data + accounts
npm run seed

# 4. Start the server (serves both API and frontend)
npm start
```

Open **http://localhost:5000** in your browser.

### Demo accounts (after seeding)
| Role  | Email                   | Password    |
|-------|-------------------------|-------------|
| Admin | admin@event.local       | admin123    |
| User  | student@event.local     | student123  |

## 📁 Project Structure

```
event-platform/
├── backend/
│   ├── server.js              # Express entry, serves API + static frontend
│   ├── package.json
│   ├── .env.example
│   ├── db/
│   │   ├── database.js        # SQLite init + schema
│   │   ├── seed.js            # Sample data
│   │   └── eventplatform.db   # (auto-created)
│   ├── middleware/auth.js     # JWT + role guard
│   ├── routes/
│   │   ├── auth.js            # /api/auth (register, login, me)
│   │   ├── events.js          # /api/events CRUD
│   │   ├── registrations.js   # /api/registrations + check-in + cert
│   │   └── admin.js           # /api/admin (analytics, reminders)
│   └── utils/
│       ├── mailer.js          # Nodemailer wrapper
│       ├── certificate.js     # PDF certificate generator
│       └── reminderJob.js     # node-cron job
└── frontend/
    ├── index.html             # Landing page
    ├── css/style.css
    ├── js/api.js              # Fetch helper + auth state
    └── pages/
        ├── login.html
        ├── register.html
        ├── events.html        # Browse events
        ├── event-detail.html  # Single event + register button
        ├── dashboard.html     # My tickets + certificates
        ├── admin.html         # Admin dashboard + analytics
        └── scanner.html       # QR ticket scanner (camera + manual)
```

## 🔌 API Reference (highlights)

| Method | Endpoint                                     | Auth   | Description                       |
|--------|----------------------------------------------|--------|-----------------------------------|
| POST   | `/api/auth/register`                         | —      | Create account                    |
| POST   | `/api/auth/login`                            | —      | Login → JWT                       |
| GET    | `/api/events?q=&category=&status=`           | —      | List events                       |
| GET    | `/api/events/:id`                            | —      | Event detail                      |
| POST   | `/api/events`                                | Admin  | Create event                      |
| PUT    | `/api/events/:id`                            | Admin  | Update event                      |
| DELETE | `/api/events/:id`                            | Admin  | Delete event                      |
| POST   | `/api/registrations/:eventId`                | User   | Register & receive QR ticket      |
| GET    | `/api/registrations/me/list`                 | User   | My registrations                  |
| GET    | `/api/registrations/:regId/qr`               | User   | Get QR data URL                   |
| POST   | `/api/registrations/checkin`                 | Admin  | Verify ticket & check in          |
| GET    | `/api/registrations/:regId/certificate`      | User   | Download PDF certificate          |
| GET    | `/api/admin/analytics`                       | Admin  | Dashboard data                    |
| POST   | `/api/admin/reminders`                       | Admin  | Schedule reminder                 |

## 🔒 Security Notes
- Passwords are hashed with bcrypt (10 rounds)
- JWT tokens expire in 7 days (configurable)
- SQL queries use parameterized statements (no SQL injection)
- Role-based middleware blocks non-admin from privileged endpoints
- Change `JWT_SECRET` in production (`.env`)

## 📝 License
MIT — built as an academic project template.
