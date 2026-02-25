const functions = require('firebase-functions');
const admin = require('firebase-admin');
const twilio = require('twilio');
const sgMail = require('@sendgrid/mail');

// Initialize Firebase Admin
admin.initializeApp();
const db = admin.firestore();

// Twilio credentials (from environment variables)
const twilioAccountSid = process.env.TWILIO_ACCOUNT_SID;
const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

// SendGrid API key (from environment variables)
const sendGridApiKey = process.env.SENDGRID_API_KEY;
const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'admin@navchetan.com';

// Initialize Twilio
const twilioClient = twilio(twilioAccountSid, twilioAuthToken);

// Initialize SendGrid
sgMail.setApiKey(sendGridApiKey);

// Cloud Function: Send OTP via Email
exports.sendOTPEmail = functions.https.onCall(async (data, context) => {
    try {
        const { email, otp, contactType } = data;

        if (!email || !otp) {
            throw new Error('Email and OTP are required');
        }

        // Verify OTP exists in Firestore
        const otpDoc = await db.collection('otp_codes').doc(email).get();
        if (!otpDoc.exists) {
            throw new Error('OTP not found in database');
        }

        if (otpDoc.data().code !== otp) {
            throw new Error('OTP mismatch');
        }

        // Send email via SendGrid
        const message = {
            to: email,
            from: fromEmail,
            subject: '🔐 NavChetan Admin OTP Verification',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #667eea;">NavChetan Admin Portal</h2>
                    <p>Your One-Time Password (OTP) to access the admin dashboard:</p>
                    <div style="background: #f0f0f0; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
                        <h1 style="color: #333; letter-spacing: 5px; margin: 0;">${otp}</h1>
                    </div>
                    <p>This OTP is valid for <strong>10 minutes</strong>.</p>
                    <p>⚠️ Never share this code with anyone.</p>
                    <hr />
                    <p style="font-size: 12px; color: #666;">If you didn't request this, please ignore this email.</p>
                </div>
            `
        };

        await sgMail.send(message);
        console.log('✅ OTP email sent to:', email);

        return {
            success: true,
            message: 'OTP sent to email successfully'
        };
    } catch (error) {
        console.error('❌ Error sending OTP email:', error);
        throw new functions.https.HttpsError('internal', 'Failed to send OTP: ' + error.message);
    }
});

// Cloud Function: Send OTP via SMS
exports.sendOTPSMS = functions.https.onCall(async (data, context) => {
    try {
        const { phone, otp } = data;

        if (!phone || !otp) {
            throw new Error('Phone and OTP are required');
        }

        // Verify OTP exists in Firestore
        const otpDocId = `phone_${phone}`;
        const otpDoc = await db.collection('otp_codes').doc(otpDocId).get();
        if (!otpDoc.exists) {
            throw new Error('OTP not found in database');
        }

        if (otpDoc.data().code !== otp) {
            throw new Error('OTP mismatch');
        }

        // Format phone number (add +91 if Indian number)
        let formattedPhone = phone;
        if (!phone.startsWith('+')) {
            formattedPhone = '+91' + phone;
        }

        // Send SMS via Twilio
        await twilioClient.messages.create({
            body: `🔐 NavChetan Admin OTP: ${otp}\n\nValid for 10 minutes. Never share this code.\n\nIf you didn't request this, please ignore.`,
            from: twilioPhoneNumber,
            to: formattedPhone
        });

        console.log('✅ OTP SMS sent to:', formattedPhone);

        return {
            success: true,
            message: 'OTP sent to phone successfully'
        };
    } catch (error) {
        console.error('❌ Error sending OTP SMS:', error);
        throw new functions.https.HttpsError('internal', 'Failed to send OTP: ' + error.message);
    }
});

// Cloud Function: Verify OTP (can be called from frontend)
exports.verifyOTP = functions.https.onCall(async (data, context) => {
    try {
        const { contact, otp, contactType } = data;

        if (!contact || !otp) {
            throw new Error('Contact and OTP required');
        }

        const otpDocId = contactType === 'email' ? contact : `phone_${contact}`;
        const otpDoc = await db.collection('otp_codes').doc(otpDocId).get();

        if (!otpDoc.exists) {
            throw new Error('OTP not found');
        }

        const otpData = otpDoc.data();

        if (otpData.code !== otp) {
            throw new Error('Invalid OTP');
        }

        if (new Date() > otpData.expiresAt.toDate()) {
            throw new Error('OTP expired');
        }

        return {
            success: true,
            userId: otpData.userId,
            email: otpData.email || contact
        };
    } catch (error) {
        console.error('❌ Error verifying OTP:', error);
        throw new functions.https.HttpsError('internal', error.message);
    }
});
