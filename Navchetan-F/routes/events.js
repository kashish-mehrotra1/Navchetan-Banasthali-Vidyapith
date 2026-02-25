const express = require('express');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get user's event registrations (must come before /:id routes)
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

// Create new event (admin)
router.post('/', async (req, res) => {
    try {
        const { title, date, location, status, image_url, description } = req.body;

        if (!title || !date || !location) {
            return res.status(400).json({ error: 'Title, date, and location are required' });
        }

        const result = await db.run(
            `INSERT INTO events (title, description, date, location, image_url, status)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [title, description, date, location, image_url, status || 'upcoming']
        );

        res.status(201).json({
            id: result.id,
            title,
            date,
            location,
            status: status || 'upcoming',
            image_url,
            description,
            message: 'Event created successfully'
        });
    } catch (error) {
        res.status(400).json({ error: error.message });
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

// Update event (admin)
router.put('/:id', async (req, res) => {
    try {
        const { title, date, location, status, image_url, description } = req.body;
        const eventId = req.params.id;

        // Check if event exists
        const event = await db.get('SELECT * FROM events WHERE id = ?', [eventId]);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }

        const updateFields = [];
        const updateValues = [];

        if (title !== undefined) {
            updateFields.push('title = ?');
            updateValues.push(title);
        }
        if (date !== undefined) {
            updateFields.push('date = ?');
            updateValues.push(date);
        }
        if (location !== undefined) {
            updateFields.push('location = ?');
            updateValues.push(location);
        }
        if (status !== undefined) {
            updateFields.push('status = ?');
            updateValues.push(status);
        }
        if (image_url !== undefined) {
            updateFields.push('image_url = ?');
            updateValues.push(image_url);
        }
        if (description !== undefined) {
            updateFields.push('description = ?');
            updateValues.push(description);
        }

        if (updateFields.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        updateValues.push(eventId);
        const sql = `UPDATE events SET ${updateFields.join(', ')} WHERE id = ?`;
        
        await db.run(sql, updateValues);

        res.json({
            id: eventId,
            message: 'Event updated successfully'
        });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Delete event (admin)
router.delete('/:id', async (req, res) => {
    try {
        const eventId = req.params.id;

        // Check if event exists
        const event = await db.get('SELECT * FROM events WHERE id = ?', [eventId]);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }

        // Delete event registrations first (foreign key constraint)
        await db.run('DELETE FROM event_registrations WHERE event_id = ?', [eventId]);

        // Delete the event
        await db.run('DELETE FROM events WHERE id = ?', [eventId]);

        res.json({ message: 'Event deleted successfully' });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

module.exports = router;


