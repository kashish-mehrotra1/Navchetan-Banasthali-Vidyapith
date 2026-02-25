const express = require('express');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all workshops
router.get('/', async (req, res) => {
    try {
        const workshops = await db.all('SELECT * FROM workshops ORDER BY date ASC');
        res.json(workshops);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single workshop
router.get('/:id', async (req, res) => {
    try {
        const workshop = await db.get('SELECT * FROM workshops WHERE id = ?', [req.params.id]);
        if (!workshop) {
            return res.status(404).json({ error: 'Workshop not found' });
        }
        res.json(workshop);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Register for workshop (requires authentication)
router.post('/:id/register', authenticateToken, async (req, res) => {
    try {
        const workshopId = req.params.id;
        const userId = req.user.id;

        // Check if workshop exists
        const workshop = await db.get('SELECT * FROM workshops WHERE id = ?', [workshopId]);
        if (!workshop) {
            return res.status(404).json({ error: 'Workshop not found' });
        }

        // Check capacity
        if (workshop.registered_count >= workshop.capacity) {
            return res.status(400).json({ error: 'Workshop is full' });
        }

        // Check if already registered
        const existing = await db.get(
            'SELECT * FROM workshop_registrations WHERE user_id = ? AND workshop_id = ?',
            [userId, workshopId]
        );

        if (existing) {
            return res.status(400).json({ error: 'Already registered for this workshop' });
        }

        // Register for workshop
        await db.run(
            'INSERT INTO workshop_registrations (user_id, workshop_id) VALUES (?, ?)',
            [userId, workshopId]
        );

        // Update registered count
        await db.run(
            'UPDATE workshops SET registered_count = registered_count + 1 WHERE id = ?',
            [workshopId]
        );

        res.json({ message: 'Successfully registered for workshop' });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Get user's workshop registrations
router.get('/user/my-workshops', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const registrations = await db.all(`
            SELECT w.*, wr.registered_at
            FROM workshops w
            JOIN workshop_registrations wr ON w.id = wr.workshop_id
            WHERE wr.user_id = ?
            ORDER BY w.date ASC
        `, [userId]);

        res.json(registrations);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
