const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'college_events.db');
const db = new sqlite3.Database(dbPath);

// Enable foreign keys
db.run('PRAGMA foreign_keys = ON');

// Initialize database tables
const initDB = () => {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            // Users table
            db.run(`
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT UNIQUE NOT NULL,
                    roll_number TEXT UNIQUE NOT NULL,
                    password TEXT NOT NULL,
                    full_name TEXT NOT NULL,
                    department TEXT,
                    semester TEXT,
                    phone TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Events table
            db.run(`
                CREATE TABLE IF NOT EXISTS events (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    description TEXT,
                    date TEXT NOT NULL,
                    time TEXT,
                    location TEXT,
                    image_url TEXT,
                    status TEXT DEFAULT 'upcoming',
                    category TEXT,
                    capacity INTEGER,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Clubs table
            db.run(`
                CREATE TABLE IF NOT EXISTS clubs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    description TEXT,
                    image_url TEXT,
                    members_count INTEGER DEFAULT 0,
                    category TEXT,
                    contact_email TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Workshops table
            db.run(`
                CREATE TABLE IF NOT EXISTS workshops (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    description TEXT,
                    date TEXT NOT NULL,
                    time TEXT,
                    instructor_name TEXT,
                    instructor_email TEXT,
                    location TEXT,
                    capacity INTEGER,
                    registered_count INTEGER DEFAULT 0,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Workshop registrations table
            db.run(`
                CREATE TABLE IF NOT EXISTS workshop_registrations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    workshop_id INTEGER NOT NULL,
                    registered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    status TEXT DEFAULT 'registered',
                    FOREIGN KEY(user_id) REFERENCES users(id),
                    FOREIGN KEY(workshop_id) REFERENCES workshops(id),
                    UNIQUE(user_id, workshop_id)
                )
            `);

            // Event registrations table
            db.run(`
                CREATE TABLE IF NOT EXISTS event_registrations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    event_id INTEGER NOT NULL,
                    registered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    status TEXT DEFAULT 'registered',
                    FOREIGN KEY(user_id) REFERENCES users(id),
                    FOREIGN KEY(event_id) REFERENCES events(id),
                    UNIQUE(user_id, event_id)
                )
            `);

            // Admin users table
            db.run(`
                CREATE TABLE IF NOT EXISTS admins (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT UNIQUE NOT NULL,
                    is_active INTEGER DEFAULT 1,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // OTP table for admin authentication
            db.run(`
                CREATE TABLE IF NOT EXISTS admin_otp (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT NOT NULL,
                    otp TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    expires_at DATETIME NOT NULL,
                    is_used INTEGER DEFAULT 0,
                    FOREIGN KEY(email) REFERENCES admins(email)
                )
            `);

            // Contact messages table
            db.run(`
                CREATE TABLE IF NOT EXISTS contact_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL,
                    phone TEXT,
                    subject TEXT,
                    message TEXT NOT NULL,
                    status TEXT DEFAULT 'new',
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `, (err) => {
                if (err) {
                    console.error('Error creating tables:', err);
                    reject(err);
                } else {
                    console.log('✅ Database tables initialized');
                    seedSampleData();
                    resolve();
                }
            });
        });
    });
};

// Seed sample data
const seedSampleData = () => {
    const bcrypt = require('bcryptjs');
    
    // Check if data already exists
    db.get('SELECT COUNT(*) as count FROM events', (err, row) => {
        if (err) return;
        
        if (row.count === 0) {
            // Add sample events
            const events = [
                {
                    title: 'Annual Music Festival',
                    description: 'Join us for a spectacular evening of music performances by talented students.',
                    date: '2026-02-28',
                    time: '18:00',
                    location: 'Main Auditorium',
                    status: 'upcoming'
                },
                {
                    title: 'Tech Innovation Summit',
                    description: 'Explore cutting-edge technologies and showcase your innovations with peers.',
                    date: '2026-03-15',
                    time: '10:00',
                    location: 'Tech Center',
                    status: 'upcoming'
                },
                {
                    title: 'College Sports Day',
                    description: 'Celebrate athleticism and sportsmanship in our annual sports extravaganza.',
                    date: '2026-03-22',
                    time: '07:00',
                    location: 'Sports Ground',
                    status: 'upcoming'
                }
            ];

            events.forEach(event => {
                db.run(
                    'INSERT INTO events (title, description, date, time, location, status) VALUES (?, ?, ?, ?, ?, ?)',
                    [event.title, event.description, event.date, event.time, event.location, event.status]
                );
            });

            // Add sample clubs
            const clubs = [
                { name: 'Coding Club', description: 'For programming enthusiasts', members_count: 150 },
                { name: 'Music Club', description: 'Music lovers unite', members_count: 120 },
                { name: 'Sports Club', description: 'Athletic and sports activities', members_count: 200 },
                { name: 'Debate Society', description: 'Develop public speaking skills', members_count: 80 }
            ];

            clubs.forEach(club => {
                db.run(
                    'INSERT INTO clubs (name, description, members_count) VALUES (?, ?, ?)',
                    [club.name, club.description, club.members_count]
                );
            });

            // Add sample workshops
            const workshops = [
                { title: 'Web Development 101', instructor_name: 'Prof. John', date: '2026-02-20', time: '14:00' },
                { title: 'Data Science Basics', instructor_name: 'Dr. Sarah', date: '2026-02-25', time: '10:00' },
                { title: 'Mobile App Development', instructor_name: 'Mr. Alex', date: '2026-03-05', time: '15:00' }
            ];

            workshops.forEach(workshop => {
                db.run(
                    'INSERT INTO workshops (title, instructor_name, date, time, capacity) VALUES (?, ?, ?, ?, ?)',
                    [workshop.title, workshop.instructor_name, workshop.date, workshop.time, 50]
                );
            });

            // Add sample user
            const hashedPassword = bcrypt.hashSync('password123', 10);
            db.run(
                'INSERT OR IGNORE INTO users (email, roll_number, password, full_name, department) VALUES (?, ?, ?, ?, ?)',
                ['student@college.com', 'CS0001', hashedPassword, 'John Doe', 'Computer Science']
            );

            // Add sample admin
            db.run(
                'INSERT OR IGNORE INTO admins (email, is_active) VALUES (?, ?)',
                ['admin@college.com', 1]
            );

            console.log('✅ Sample data seeded');
        }
    });
};

module.exports = {
    db,
    initDB,
    run: (sql, params = []) => {
        return new Promise((resolve, reject) => {
            db.run(sql, params, function(err) {
                if (err) reject(err);
                else resolve({ id: this.lastID, changes: this.changes });
            });
        });
    },
    get: (sql, params = []) => {
        return new Promise((resolve, reject) => {
            db.get(sql, params, (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    },
    all: (sql, params = []) => {
        return new Promise((resolve, reject) => {
            db.all(sql, params, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }
};
