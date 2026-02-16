const express = require('express');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
    try {
        const user = await db.get(
            'SELECT id, email, roll_number, full_name, department, semester, phone, created_at FROM users WHERE id = ?',
            [req.user.id]
        );

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get user dashboard data
router.get('/dashboard', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        // Get user info
        const user = await db.get(
            'SELECT id, email, roll_number, full_name, department FROM users WHERE id = ?',
            [userId]
        );

        // Get event registrations count
        const eventStats = await db.get(
            'SELECT COUNT(*) as count FROM event_registrations WHERE user_id = ?',
            [userId]
        );

        // Get workshop registrations count
        const workshopStats = await db.get(
            'SELECT COUNT(*) as count FROM workshop_registrations WHERE user_id = ?',
            [userId]
        );

        // Get recent events
        const recentEvents = await db.all(`
            SELECT e.title, e.date, er.registered_at
            FROM events e
            JOIN event_registrations er ON e.id = er.event_id
            WHERE er.user_id = ?
            ORDER BY er.registered_at DESC
            LIMIT 5
        `, [userId]);

        res.json({
            user,
            stats: {
                events_registered: eventStats.count,
                workshops_registered: workshopStats.count,
                total_activities: eventStats.count + workshopStats.count
            },
            recent_events: recentEvents
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
