const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('../db');

const router = express.Router();

// Role Check Endpoint
router.get('/check-role', (req, res) => {
    const token = req.headers.authorization?.split('Bearer ')[1];
    
    if (!token) {
        return res.json({
            authenticated: false,
            role: null,
            message: 'No token provided'
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        res.json({
            authenticated: true,
            role: decoded.role || 'student',
            userId: decoded.id,
            email: decoded.email,
            full_name: decoded.full_name
        });
    } catch (error) {
        res.status(401).json({
            authenticated: false,
            role: null,
            message: 'Invalid token'
        });
    }
});

// Register
router.post('/register', async (req, res) => {
    try {
        const { email, roll_number, password, full_name, department } = req.body;

        if (!email || !roll_number || !password || !full_name) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const hashedPassword = bcrypt.hashSync(password, 10);

        const result = await db.run(
            'INSERT INTO users (email, roll_number, password, full_name, department, role) VALUES (?, ?, ?, ?, ?, ?)',
            [email, roll_number, hashedPassword, full_name, department, 'student']
        );

        const token = jwt.sign(
            { id: result.id, email, roll_number, role: 'student', full_name },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRY }
        );

        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: { id: result.id, email, roll_number, full_name, role: 'student' }
        });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, roll_number, password } = req.body;

        if (!email || !roll_number || !password) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const user = await db.get(
            'SELECT * FROM users WHERE email = ? AND roll_number = ?',
            [email, roll_number]
        );

        if (!user) {
            return res.status(401).json({ error: 'Invalid email or roll number' });
        }

        const passwordMatch = bcrypt.compareSync(password, user.password);

        if (!passwordMatch) {
            return res.status(401).json({ error: 'Incorrect password' });
        }

        const userRole = user.role || 'student';
        const token = jwt.sign(
            { id: user.id, email: user.email, roll_number: user.roll_number, role: userRole, full_name: user.full_name },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRY }
        );

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                email: user.email,
                roll_number: user.roll_number,
                full_name: user.full_name,
                department: user.department,
                role: userRole
            }
        });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

module.exports = router;
