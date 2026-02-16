const express = require('express');
const db = require('../db');

const router = express.Router();

// Submit contact form
router.post('/', async (req, res) => {
    try {
        const { name, email, phone, subject, message } = req.body;

        if (!name || !email || !subject || !message) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        await db.run(
            'INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)',
            [name, email, phone, subject, message]
        );

        res.status(201).json({
            message: 'Thank you for contacting us. We will get back to you soon.',
            email: email
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
