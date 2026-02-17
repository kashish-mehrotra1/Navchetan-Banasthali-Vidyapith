const express = require('express');
const db = require('../db');

const router = express.Router();

const requireAdminToken = (req, res, next) => {
    const token = req.headers['x-admin-token'];
    if (!token || token !== process.env.ADMIN_TOKEN) {
        return res.status(403).json({ error: 'Admin token invalid' });
    }
    next();
};

// Get all contact messages (admin only)
router.get('/messages', requireAdminToken, async (req, res) => {
    try {
        const messages = await db.all(
            `SELECT id, name, email, phone, subject, message, status, created_at
             FROM contact_messages
             ORDER BY created_at DESC`
        );
        res.json(messages);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
