const express = require('express');
const db = require('../db');

const router = express.Router();

// Get all clubs
router.get('/', async (req, res) => {
    try {
        const clubs = await db.all('SELECT * FROM clubs ORDER BY members_count DESC');
        res.json(clubs);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single club
router.get('/:id', async (req, res) => {
    try {
        const club = await db.get('SELECT * FROM clubs WHERE id = ?', [req.params.id]);
        if (!club) {
            return res.status(404).json({ error: 'Club not found' });
        }
        res.json(club);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
