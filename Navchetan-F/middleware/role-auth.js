/**
 * Role-Based Authentication Middleware
 * Verifies user role and grants access to protected routes
 */

// Middleware to verify admin role
const verifyAdmin = (req, res, next) => {
    try {
        const user = req.user;
        
        if (!user) {
            return res.status(401).json({ 
                error: 'Authentication required', 
                message: 'Please login first' 
            });
        }

        if (user.role !== 'admin') {
            return res.status(403).json({ 
                error: 'Access denied', 
                message: 'Only admins can access this resource' 
            });
        }

        next();
    } catch (error) {
        res.status(500).json({ error: 'Authorization error', details: error.message });
    }
};

// Middleware to verify moderator or admin role
const verifyModerator = (req, res, next) => {
    try {
        const user = req.user;
        
        if (!user) {
            return res.status(401).json({ 
                error: 'Authentication required' 
            });
        }

        if (user.role !== 'admin' && user.role !== 'moderator') {
            return res.status(403).json({ 
                error: 'Access denied', 
                message: 'Only admins and moderators can access this resource' 
            });
        }

        next();
    } catch (error) {
        res.status(500).json({ error: 'Authorization error' });
    }
};

// Middleware to allow all authenticated users
const verifyAuth = (req, res, next) => {
    try {
        const user = req.user;
        
        if (!user) {
            return res.status(401).json({ 
                error: 'Authentication required', 
                message: 'Please login first' 
            });
        }

        next();
    } catch (error) {
        res.status(500).json({ error: 'Authentication error' });
    }
};

// Middleware to extract user from request (sets req.user)
const extractUser = (req, res, next) => {
    try {
        // Get token from Authorization header
        const token = req.headers.authorization?.split('Bearer ')[1];
        
        // For now, we'll set a test user (in production, verify JWT)
        // This will be replaced with Firebase token verification
        req.user = req.decodedToken || null;
        
        next();
    } catch (error) {
        req.user = null;
        next();
    }
};

module.exports = {
    verifyAdmin,
    verifyModerator,
    verifyAuth,
    extractUser
};
