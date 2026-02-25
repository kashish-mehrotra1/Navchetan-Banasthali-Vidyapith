/* Admin Authentication Middleware - Firestore Version
   Verifies JWT token and checks admin role in Firestore
   For Cloud Functions deployment
*/

const jwt = require('jsonwebtoken');
const admin = require('firebase-admin');

const db = admin.firestore();

const authenticateAdmin = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Access token required' });
        }

        const token = authHeader.substring(7);

        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET || 'navchetan-secret-key-2026');
        } catch (error) {
            return res.status(401).json({ error: 'Invalid or expired token' });
        }

        const userDoc = await db.collection('users').doc(decoded.id).get();

        if (!userDoc.exists) {
            return res.status(403).json({ error: 'User not found' });
        }

        const userData = userDoc.data();
        if (!userData.is_admin) {
            return res.status(403).json({ error: 'Admin access required' });
        }

        req.user = {
            id: decoded.id,
            email: decoded.email,
            role: decoded.role
        };

        next();
    } catch (error) {
        console.error('Authentication error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = {
    authenticateAdmin
};
