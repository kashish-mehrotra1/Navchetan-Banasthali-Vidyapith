const express = require('express');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all events with optional filtering
router.get('/', async (req, res) => {
    try {
        const { status } = req.query;
        let sql = 'SELECT * FROM events';
        let params = [];

        if (status) {
            sql += ' WHERE status = ?';
            params.push(status);
        }

        sql += ' ORDER BY date ASC';
        const events = await db.all(sql, params);
        res.json(events);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single event
router.get('/:id', async (req, res) => {
    try {
        const event = await db.get('SELECT * FROM events WHERE id = ?', [req.params.id]);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }
        res.json(event);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Register for event (requires authentication)
router.post('/:id/register', authenticateToken, async (req, res) => {
    try {
        const eventId = req.params.id;
        const userId = req.user.id;

        // Check if event exists
        const event = await db.get('SELECT * FROM events WHERE id = ?', [eventId]);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }

        // Check if already registered
        const existing = await db.get(
            'SELECT * FROM event_registrations WHERE user_id = ? AND event_id = ?',
            [userId, eventId]
        );

        if (existing) {
            return res.status(400).json({ error: 'Already registered for this event' });
        }

        // Register for event
        await db.run(
            'INSERT INTO event_registrations (user_id, event_id) VALUES (?, ?)',
            [userId, eventId]
        );

        res.json({ message: 'Successfully registered for event' });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Get user's event registrations
router.get('/user/my-events', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const registrations = await db.all(`
            SELECT e.*, er.registered_at
            FROM events e
            JOIN event_registrations er ON e.id = er.event_id
            WHERE er.user_id = ?
            ORDER BY e.date ASC
        `, [userId]);

        res.json(registrations);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
