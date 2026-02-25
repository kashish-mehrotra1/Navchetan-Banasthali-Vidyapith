/* Admin Logger - Firestore Version
   For Cloud Functions deployment
*/

const admin = require('firebase-admin');

const db = admin.firestore();

const logAdminAction = async (adminId, action, resourceType, resourceId, details = null, req = null) => {
    try {
        const ipAddress = req ? (req.headers['x-forwarded-for'] || req.connection.remoteAddress) : null;
        const userAgent = req ? req.headers['user-agent'] : null;

        await db.collection('admin_logs').add({
            admin_id: adminId,
            action,
            resource_type: resourceType,
            resource_id: resourceId,
            details: details ? JSON.stringify(details) : null,
            ip_address: ipAddress,
            user_agent: userAgent,
            created_at: admin.firestore.FieldValue.serverTimestamp()
        });

        console.log(`✅ Admin action logged: ${action} on ${resourceType}/${resourceId} by admin ${adminId}`);
    } catch (error) {
        console.error('Error logging admin action:', error);
    }
};

const getAdminLogs = async (filters = {}) => {
    try {
        let query = db.collection('admin_logs');

        if (filters.adminId) {
            query = query.where('admin_id', '==', parseInt(filters.adminId));
        }

        if (filters.action) {
            query = query.where('action', '==', filters.action);
        }

        if (filters.resourceType) {
            query = query.where('resource_type', '==', filters.resourceType);
        }

        const snapshot = await query
            .orderBy('created_at', 'desc')
            .limit(100)
            .get();

        const logs = [];
        for (const doc of snapshot.docs) {
            const log = doc.data();
            let adminUser = {};
            try {
                const adminDoc = await db.collection('users').doc(String(log.admin_id)).get();
                if (adminDoc.exists) {
                    adminUser = adminDoc.data();
                }
            } catch (err) {
                console.error('Could not fetch admin user details:', err);
            }

            logs.push({
                id: doc.id,
                ...log,
                admin_email: adminUser?.email || 'Unknown',
                admin_name: adminUser?.full_name || 'Unknown',
                created_at: log.created_at?.toDate?.() || new Date()
            });
        }

        return logs;
    } catch (error) {
        console.error('Error retrieving logs:', error);
        throw error;
    }
};

module.exports = {
    logAdminAction,
    getAdminLogs
};
