require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const { initDB } = require('./db');
const { extractUser, verifyAdmin } = require('./middleware/role-auth');

const app = express();

// Middleware
const corsOptions = {
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
};
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.static(path.join(__dirname, '.')));
app.use(extractUser); // Add role-based auth middleware

// Initialize database
initDB().catch(err => {
    console.error('Database initialization failed:', err);
    process.exit(1);
});

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/events', require('./routes/events'));
app.use('/api/workshops', require('./routes/workshops'));
app.use('/api/clubs', require('./routes/clubs'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/users', require('./routes/users'));
app.use('/api/admin', require('./routes/admin'));

// Role Check Endpoint (for frontend to verify user role)
app.get('/api/user/role', (req, res) => {
    res.json({
        authenticated: !!req.user,
        role: req.user?.role || null,
        user: req.user ? { email: req.user.email, full_name: req.user.full_name } : null
    });
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'College Events Portal API is running' });
});

// All other routes should serve index.html for single-page app behavior
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        error: err.message || 'Internal server error'
    });
});

// If run directly, start local server (keeps backward compatibility)
if (require.main === module) {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
        console.log(`🚀 College Events Portal running on http://localhost:${PORT}`);
        console.log(`📢 API endpoints available at http://localhost:${PORT}/api`);
    });
}

// Export app for serverless wrappers (Netlify Functions / tests)
module.exports = app;
