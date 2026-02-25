/* Admin Authentication Routes - Firestore Version
   For Cloud Functions deployment
*/

const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const admin = require('firebase-admin');
const sgMail = require('@sendgrid/mail');
const { getUserByEmail } = require('../firestore-db');
const { authenticateAdmin } = require('../middleware/admin-auth-firestore');
const { logAdminAction, getAdminLogs } = require('../utils/admin-logger-firestore');

const db = admin.firestore();
sgMail.setApiKey(process.env.SENDGRID_API_KEY || '');

const router = express.Router();

const adminLoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: 'Too many login attempts. Please try again after 15 minutes.',
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => process.env.NODE_ENV === 'development',
    keyGenerator: (req) => req.body.email || req.ip
});

const otpRequestLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 3,
    message: 'Too many OTP requests. Please try again after 5 minutes.',
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => process.env.NODE_ENV === 'development',
    keyGenerator: (req) => req.body.email || req.ip
});

/**
 * Generate random 6-digit OTP
 */
const generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Send OTP email using SendGrid
 */
const sendOtpEmail = async (email, otp) => {
    try {
        if (!process.env.SENDGRID_API_KEY) {
            console.warn('⚠️  SENDGRID_API_KEY not set, skipping email send (DEV MODE)');
            return true;
        }

        const message = {
            to: email,
            from: process.env.SENDGRID_FROM_EMAIL || 'noreply@navchetan.com',
            subject: '🔐 Admin Panel Login - OTP Verification',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
                    <h2 style="color: #333;">Admin Panel Login</h2>
                    <p style="font-size: 16px; margin: 20px 0;">Your One-Time Password (OTP) is:</p>
                    <div style="background-color: #f0f0f0; padding: 15px; border-radius: 5px; text-align: center;">
                        <h1 style="color: #007bff; letter-spacing: 5px; margin: 0;">${otp}</h1>
                    </div>
                    <p style="font-size: 14px; color: #666; margin-top: 20px;">
                        <strong>This OTP will expire in 10 minutes.</strong>
                    </p>
                    <p style="font-size: 14px; color: #666;">
                        If you did not request this login, please ignore this email.
                    </p>
                    <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
                    <p style="font-size: 12px; color: #999;">
                        This is an automated message. Please do not reply to this email.
                    </p>
                </div>
            `
        };

        await sgMail.send(message);
        console.log(`✅ OTP sent to ${email}`);
        return true;
    } catch (error) {
        console.error('❌ Error sending OTP email:', error.message);
        throw new Error('Failed to send OTP email');
    }
};

/**
 * Step 1: Request OTP - Send OTP to admin email
 */
router.post('/request-otp', otpRequestLimiter, async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }

        // Check if email is registered as admin
        const adminDoc = await db.collection('admins').where('email', '==', email).where('is_active', '==', true).limit(1).get();

        if (adminDoc.empty) {
            return res.status(401).json({ error: 'Admin email not found or inactive' });
        }

        // Generate OTP
        const otp = generateOtp();

        // Store OTP in Firestore with 10 minute expiry
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        await db.collection('admin_otp').doc(email).set({
            email,
            otp,
            created_at: admin.firestore.FieldValue.serverTimestamp(),
            expires_at: admin.firestore.Timestamp.fromDate(expiresAt),
            is_used: false,
            attempt_count: 0
        });

        // Send OTP email
        await sendOtpEmail(email, otp);

        res.json({
            message: 'OTP sent to your email',
            email: email
        });
    } catch (error) {
        console.error('Error requesting OTP:', error.message);
        res.status(500).json({ error: error.message || 'Failed to send OTP' });
    }
});

/**
 * Step 2: Verify OTP and generate JWT token
 */
router.post('/verify-otp', adminLoginLimiter, async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({ error: 'Email and OTP are required' });
        }

        // Get OTP record
        const otpDoc = await db.collection('admin_otp').doc(email).get();

        if (!otpDoc.exists) {
            return res.status(401).json({ error: 'Invalid OTP' });
        }

        const otpData = otpDoc.data();

        // Check if OTP has been used
        if (otpData.is_used) {
            return res.status(401).json({ error: 'OTP has already been used' });
        }

        // Check if OTP has expired
        const expiresAt = otpData.expires_at.toDate();
        if (expiresAt < new Date()) {
            return res.status(401).json({ error: 'OTP has expired' });
        }

        // Check OTP value
        if (otpData.otp !== otp) {
            // Increment attempt count
            const newAttemptCount = (otpData.attempt_count || 0) + 1;
            if (newAttemptCount >= 3) {
                // Lock OTP after 3 failed attempts
                await db.collection('admin_otp').doc(email).update({
                    is_used: true,
                    attempt_count: newAttemptCount
                });
                return res.status(401).json({ error: 'Too many failed attempts. Request a new OTP.' });
            }

            await db.collection('admin_otp').doc(email).update({
                attempt_count: newAttemptCount
            });

            return res.status(401).json({ error: 'Invalid OTP' });
        }

        // Mark OTP as used
        await db.collection('admin_otp').doc(email).update({
            is_used: true
        });

        // Get admin details
        const adminDocs = await db.collection('admins').where('email', '==', email).limit(1).get();
        const adminData = adminDocs.docs[0].data();
        const adminId = adminDocs.docs[0].id;

        // Generate JWT token
        const adminToken = jwt.sign(
            { id: adminId, email, role: 'admin' },
            process.env.JWT_SECRET || 'navchetan-secret-key-2026',
            { expiresIn: '24h' }
        );

        // Log the login
        await logAdminAction(
            adminId,
            'admin_login_otp',
            'auth',
            adminId,
            { email, timestamp: new Date().toISOString() }
        );

        res.json({
            message: 'Admin login successful',
            token: adminToken,
            email: email,
            admin: {
                id: adminId,
                email: adminData.email,
                name: adminData.name || 'Admin'
            }
        });
    } catch (error) {
        console.error('Error verifying OTP:', error.message);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
});

/**
 * Password-based login (fallback)
 */
router.post('/admin-login', adminLoginLimiter, async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password required' });
        }

        const user = await getUserByEmail(email);

        if (!user || !user.is_admin) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const passwordMatch = bcrypt.compareSync(password, user.password);
        if (!passwordMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.admin_role || 'admin'
            },
            process.env.JWT_SECRET || 'navchetan-secret-key-2026',
            { expiresIn: '8h' }
        );

        await logAdminAction(
            user.id,
            'admin_login',
            'auth',
            user.id,
            { email: user.email, timestamp: new Date().toISOString() },
            req
        );

        res.json({
            message: 'Admin login successful',
            token,
            user: {
                id: user.id,
                email: user.email,
                full_name: user.full_name,
                role: user.admin_role
            }
        });
    } catch (error) {
        console.error('Admin login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

router.post('/admin-logout', authenticateAdmin, async (req, res) => {
    try {
        await logAdminAction(
            req.user.id,
            'admin_logout',
            'auth',
            req.user.id,
            { email: req.user.email, timestamp: new Date().toISOString() },
            req
        );

        res.json({ message: 'Admin logout successful' });
    } catch (error) {
        console.error('Admin logout error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

router.get('/logs', authenticateAdmin, async (req, res) => {
    try {
        const filters = {
            adminId: req.query.adminId,
            action: req.query.action,
            resourceType: req.query.resourceType
        };

        const logs = await getAdminLogs(filters);
        res.json({
            message: 'Admin logs retrieved',
            total: logs.length,
            logs
        });
    } catch (error) {
        console.error('Error retrieving logs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

router.get('/verify-admin', authenticateAdmin, (req, res) => {
    res.json({
        message: 'Token is valid',
        user: req.user
    });
});

module.exports = router;
