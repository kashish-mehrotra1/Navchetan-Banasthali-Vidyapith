const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { sendOtpEmail, generateOtp } = require('../email-service');

const router = express.Router();

// Middleware to verify admin JWT token
const requireAdminToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Admin token required' });
    }

    jwt.verify(token, process.env.JWT_SECRET + '_admin', (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired admin token' });
        }
        req.admin = user;
        next();
    });
};

// Step 1: Request OTP - Send OTP to admin email
router.post('/request-otp', async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }

        // Check if email is registered as admin
        const admin = await db.get(
            'SELECT * FROM admins WHERE email = ? AND is_active = 1',
            [email]
        );

        if (!admin) {
            return res.status(401).json({ error: 'Admin email not found or inactive' });
        }

        // Generate OTP
        const otp = generateOtp();

        // Store OTP in database with 10 minute expiry
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
        
        await db.run(
            'INSERT INTO admin_otp (email, otp, expires_at, is_used) VALUES (?, ?, ?, ?)',
            [email, otp, expiresAt.toISOString(), 0]
        );

        // Send OTP email
        const emailSent = await sendOtpEmail(email, otp);

        if (!emailSent) {
            return res.status(500).json({ error: 'Failed to send OTP email' });
        }

        res.json({
            message: 'OTP sent to your email',
            email: email
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Step 2: Verify OTP and generate JWT token
router.post('/verify-otp', async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({ error: 'Email and OTP are required' });
        }

        // Find the OTP record
        const otpRecord = await db.get(
            'SELECT * FROM admin_otp WHERE email = ? AND otp = ? AND is_used = 0 ORDER BY created_at DESC LIMIT 1',
            [email, otp]
        );

        if (!otpRecord) {
            return res.status(401).json({ error: 'Invalid OTP' });
        }

        // Check if OTP has expired
        if (new Date(otpRecord.expires_at) < new Date()) {
            return res.status(401).json({ error: 'OTP has expired' });
        }

        // Mark OTP as used
        await db.run(
            'UPDATE admin_otp SET is_used = 1 WHERE id = ?',
            [otpRecord.id]
        );

        // Generate JWT token
        const adminToken = jwt.sign(
            { email, role: 'admin' },
            process.env.JWT_SECRET + '_admin',
            { expiresIn: '24h' }
        );

        res.json({
            message: 'Admin login successful',
            token: adminToken,
            email: email
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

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

// Update message status (admin only)
router.put('/messages/:id', requireAdminToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!status) {
            return res.status(400).json({ error: 'Status is required' });
        }

        await db.run(
            'UPDATE contact_messages SET status = ? WHERE id = ?',
            [status, id]
        );

        res.json({ message: 'Message status updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get admin dashboard stats (admin only)
router.get('/stats', requireAdminToken, async (req, res) => {
    try {
        const stats = await Promise.all([
            db.get('SELECT COUNT(*) as count FROM users'),
            db.get('SELECT COUNT(*) as count FROM events'),
            db.get('SELECT COUNT(*) as count FROM workshops'),
            db.get('SELECT COUNT(*) as count FROM clubs'),
            db.get('SELECT COUNT(*) as count FROM contact_messages WHERE status = "new"')
        ]);

        res.json({
            users: stats[0].count,
            events: stats[1].count,
            workshops: stats[2].count,
            clubs: stats[3].count,
            unreadMessages: stats[4].count
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
