/* Firestore Database Module - for Cloud Functions/Backend
   This replaces SQLite db.js for cloud deployment
*/

const admin = require('firebase-admin');

const db = admin.firestore();

/**
 * Get a single user by email
 */
const getUserByEmail = async (email) => {
    try {
        const snapshot = await db.collection('users')
            .where('email', '==', email)
            .limit(1)
            .get();

        if (snapshot.empty) {
            return null;
        }

        const doc = snapshot.docs[0];
        return { id: doc.id, ...doc.data() };
    } catch (error) {
        console.error('Error fetching user by email:', error);
        throw error;
    }
};

/**
 * Get a user by ID
 */
const getUserById = async (userId) => {
    try {
        const doc = await db.collection('users').doc(userId).get();
        if (!doc.exists) {
            return null;
        }
        return { id: doc.id, ...doc.data() };
    } catch (error) {
        console.error('Error fetching user by ID:', error);
        throw error;
    }
};

/**
 * Create or update a user
 */
const createOrUpdateUser = async (userData) => {
    try {
        const { id, ...rest } = userData;

        if (id) {
            await db.collection('users').doc(id).update({
                ...rest,
                updated_at: admin.firestore.FieldValue.serverTimestamp()
            });
            return { id, ...rest };
        }

        const docRef = await db.collection('users').add({
            ...userData,
            created_at: admin.firestore.FieldValue.serverTimestamp()
        });
        return { id: docRef.id, ...userData };
    } catch (error) {
        console.error('Error creating/updating user:', error);
        throw error;
    }
};

/**
 * Log admin action
 */
const logAdminAction = async (adminId, action, resourceType, resourceId, details = null, ipAddress = null, userAgent = null) => {
    try {
        await db.collection('admin_logs').add({
            admin_id: adminId,
            action,
            resource_type: resourceType,
            resource_id: resourceId,
            details,
            ip_address: ipAddress,
            user_agent: userAgent,
            created_at: admin.firestore.FieldValue.serverTimestamp()
        });

        console.log(`✅ Admin action logged: ${action} on ${resourceType}/${resourceId} by admin ${adminId}`);
    } catch (error) {
        console.error('Error logging admin action:', error);
    }
};

/**
 * Get admin logs with filters
 */
const getAdminLogs = async (filters = {}) => {
    try {
        let query = db.collection('admin_logs');

        if (filters.adminId) {
            query = query.where('admin_id', '==', filters.adminId);
        }

        if (filters.action) {
            query = query.where('action', '==', filters.action);
        }

        if (filters.resourceType) {
            query = query.where('resource_type', '==', filters.resourceType);
        }

        const snapshot = await query.orderBy('created_at', 'desc').limit(100).get();

        const logs = [];
        for (const doc of snapshot.docs) {
            const log = doc.data();
            const adminUser = await getUserById(log.admin_id);
            logs.push({
                id: doc.id,
                ...log,
                admin_email: adminUser?.email,
                admin_name: adminUser?.full_name,
                created_at: log.created_at?.toDate?.() || new Date()
            });
        }

        return logs;
    } catch (error) {
        console.error('Error retrieving logs:', error);
        throw error;
    }
};

/**
 * Initialize Firestore collections for local development
 */
const initFirestore = async () => {
    try {
        const usersSnapshot = await db.collection('users').limit(1).get();

        if (usersSnapshot.empty) {
            const bcrypt = require('bcryptjs');
            const adminPassword = bcrypt.hashSync('admin@123', 10);

            await db.collection('users').doc('admin-1').set({
                email: 'admin@navchetan.com',
                roll_number: 'ADMIN001',
                password: adminPassword,
                full_name: 'Admin User',
                department: 'Administration',
                is_admin: 1,
                admin_role: 'super-admin',
                created_at: admin.firestore.FieldValue.serverTimestamp()
            });

            const userPassword = bcrypt.hashSync('password123', 10);
            await db.collection('users').doc('user-1').set({
                email: 'student@college.com',
                roll_number: 'CS0001',
                password: userPassword,
                full_name: 'John Doe',
                department: 'Computer Science',
                is_admin: 0,
                created_at: admin.firestore.FieldValue.serverTimestamp()
            });

            console.log('✅ Sample users seeded in Firestore');
        }

        // Initialize admins collection
        const adminsSnapshot = await db.collection('admins').limit(1).get();
        if (adminsSnapshot.empty) {
            await db.collection('admins').doc('admin-1').set({
                email: 'admin@college.com',
                name: 'Admin User',
                is_active: true,
                created_at: admin.firestore.FieldValue.serverTimestamp()
            });

            console.log('✅ Admin user seeded in Firestore');
        }
    } catch (error) {
        console.error('Error initializing Firestore:', error);
    }
};

module.exports = {
    db,
    getUserByEmail,
    getUserById,
    createOrUpdateUser,
    logAdminAction,
    getAdminLogs,
    initFirestore
};
