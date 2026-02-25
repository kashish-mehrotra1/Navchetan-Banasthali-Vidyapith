/* Migration Script: SQLite → Firestore
   Run this script to migrate data from local SQLite database to Firebase Firestore
   
   Usage:
   1. Install firebase-admin: npm install firebase-admin
   2. Set GOOGLE_APPLICATION_CREDENTIALS environment variable to your Firebase service account JSON
   3. Run: node migrate-to-firestore.js
*/

const admin = require('firebase-admin');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Initialize Firebase Admin SDK
const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!serviceAccountPath) {
    console.error('ERROR: Set GOOGLE_APPLICATION_CREDENTIALS environment variable');
    console.error('Download your Firebase service account from Firebase Console > Project Settings > Service Accounts');
    process.exit(1);
}

admin.initializeApp({
    credential: admin.credential.cert(require(serviceAccountPath))
});

const firestore = admin.firestore();

// Connect to SQLite database
const dbPath = path.join(__dirname, 'public', 'college_events.db');
const sqliteDb = new sqlite3.Database(dbPath);

let migratedCount = {
    users: 0,
    admin_logs: 0,
    events: 0,
    clubs: 0,
    workshops: 0
};

/**
 * Run query on SQLite database
 */
const queryAllFromSqlite = (sql) => {
    return new Promise((resolve, reject) => {
        sqliteDb.all(sql, (err, rows) => {
            if (err) reject(err);
            else resolve(rows || []);
        });
    });
};

/**
 * Migrate users from SQLite to Firestore
 */
const migrateUsers = async () => {
    console.log('\n📝 Migrating users...');
    try {
        const users = await queryAllFromSqlite(`
            SELECT id, email, roll_number, password, full_name, department, semester, phone, is_admin, admin_role, created_at
            FROM users
        `);

        for (const user of users) {
            await firestore.collection('users').doc(String(user.id)).set({
                email: user.email,
                roll_number: user.roll_number,
                password: user.password,
                full_name: user.full_name,
                department: user.department,
                semester: user.semester,
                phone: user.phone,
                is_admin: user.is_admin,
                admin_role: user.admin_role,
                created_at: admin.firestore.Timestamp.fromDate(new Date(user.created_at))
            });

            migratedCount.users++;
        }

        console.log(`✅ Migrated ${migratedCount.users} users`);
    } catch (error) {
        console.error('❌ Error migrating users:', error);
    }
};

/**
 * Migrate admin logs from SQLite to Firestore
 */
const migrateAdminLogs = async () => {
    console.log('\n📝 Migrating admin logs...');
    try {
        const logs = await queryAllFromSqlite(`
            SELECT id, admin_id, action, resource_type, resource_id, details, ip_address, user_agent, created_at
            FROM admin_logs
        `);

        for (const log of logs) {
            await firestore.collection('admin_logs').doc(String(log.id)).set({
                admin_id: log.admin_id,
                action: log.action,
                resource_type: log.resource_type,
                resource_id: log.resource_id,
                details: log.details,
                ip_address: log.ip_address,
                user_agent: log.user_agent,
                created_at: admin.firestore.Timestamp.fromDate(new Date(log.created_at))
            });

            migratedCount.admin_logs++;
        }

        console.log(`✅ Migrated ${migratedCount.admin_logs} admin logs`);
    } catch (error) {
        console.error('❌ Error migrating admin logs:', error);
    }
};

/**
 * Migrate events from SQLite to Firestore
 */
const migrateEvents = async () => {
    console.log('\n📝 Migrating events...');
    try {
        const events = await queryAllFromSqlite(`
            SELECT id, title, description, date, time, location, image_url, status, category, capacity, created_at
            FROM events
        `);

        for (const event of events) {
            await firestore.collection('events').doc(String(event.id)).set({
                title: event.title,
                description: event.description,
                date: event.date,
                time: event.time,
                location: event.location,
                image_url: event.image_url,
                status: event.status,
                category: event.category,
                capacity: event.capacity,
                created_at: admin.firestore.Timestamp.fromDate(new Date(event.created_at))
            });

            migratedCount.events++;
        }

        console.log(`✅ Migrated ${migratedCount.events} events`);
    } catch (error) {
        console.error('❌ Error migrating events:', error);
    }
};

/**
 * Migrate clubs from SQLite to Firestore
 */
const migrateClubs = async () => {
    console.log('\n📝 Migrating clubs...');
    try {
        const clubs = await queryAllFromSqlite(`
            SELECT id, name, description, image_url, members_count, category, contact_email, created_at
            FROM clubs
        `);

        for (const club of clubs) {
            await firestore.collection('clubs').doc(String(club.id)).set({
                name: club.name,
                description: club.description,
                image_url: club.image_url,
                members_count: club.members_count,
                category: club.category,
                contact_email: club.contact_email,
                created_at: admin.firestore.Timestamp.fromDate(new Date(club.created_at))
            });

            migratedCount.clubs++;
        }

        console.log(`✅ Migrated ${migratedCount.clubs} clubs`);
    } catch (error) {
        console.error('❌ Error migrating clubs:', error);
    }
};

/**
 * Migrate workshops from SQLite to Firestore
 */
const migrateWorkshops = async () => {
    console.log('\n📝 Migrating workshops...');
    try {
        const workshops = await queryAllFromSqlite(`
            SELECT id, title, description, date, time, instructor_name, instructor_email, location, capacity, registered_count, created_at
            FROM workshops
        `);

        for (const workshop of workshops) {
            await firestore.collection('workshops').doc(String(workshop.id)).set({
                title: workshop.title,
                description: workshop.description,
                date: workshop.date,
                time: workshop.time,
                instructor_name: workshop.instructor_name,
                instructor_email: workshop.instructor_email,
                location: workshop.location,
                capacity: workshop.capacity,
                registered_count: workshop.registered_count,
                created_at: admin.firestore.Timestamp.fromDate(new Date(workshop.created_at))
            });

            migratedCount.workshops++;
        }

        console.log(`✅ Migrated ${migratedCount.workshops} workshops`);
    } catch (error) {
        console.error('❌ Error migrating workshops:', error);
    }
};

/**
 * Run all migrations
 */
const runMigration = async () => {
    try {
        console.log('🚀 Starting SQLite to Firestore migration...\n');

        await migrateUsers();
        await migrateAdminLogs();
        await migrateEvents();
        await migrateClubs();
        await migrateWorkshops();

        console.log('\n✨ Migration complete!');
        console.log('\nMigration Summary:');
        console.log(`  Users: ${migratedCount.users}`);
        console.log(`  Admin Logs: ${migratedCount.admin_logs}`);
        console.log(`  Events: ${migratedCount.events}`);
        console.log(`  Clubs: ${migratedCount.clubs}`);
        console.log(`  Workshops: ${migratedCount.workshops}`);

        sqliteDb.close();
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error);
        sqliteDb.close();
        process.exit(1);
    }
};

// Run migration
runMigration();
