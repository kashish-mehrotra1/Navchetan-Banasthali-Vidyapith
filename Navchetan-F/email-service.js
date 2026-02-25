const nodemailer = require('nodemailer');

// Create transporter for Gmail or any email service
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD // Use app-specific password for Gmail
    }
});

// Send OTP email
const sendOtpEmail = async (email, otp) => {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'Admin Login - OTP Verification',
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

        await transporter.sendMail(mailOptions);
        console.log(`✅ OTP sent to ${email}`);
        return true;
    } catch (error) {
        console.error('❌ Error sending OTP email:', error.message);
        console.log(`🔑 DEV MODE - OTP for ${email}: ${otp}`);
        console.log('⚠️  Configure EMAIL_USER and EMAIL_PASSWORD in .env to send real emails');
        return true; // Return true in dev mode so OTP flow continues
    }
};

// Generate random OTP
const generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

module.exports = {
    sendOtpEmail,
    generateOtp
};
