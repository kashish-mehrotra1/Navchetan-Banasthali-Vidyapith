# Admin OTP Authentication Setup Guide

## Overview
The admin panel now uses **OTP (One-Time Password) authentication** sent via email instead of a static password.

## Prerequisites
- Node.js installed
- Gmail account or SMTP email service
- Admin email registered in the database

## Step 1: Gmail Configuration

### For Gmail Users:

1. **Enable 2-Factor Authentication**
   - Go to: https://myaccount.google.com/security
   - Enable 2-Step Verification

2. **Create App Password**
   - Go to: https://myaccount.google.com/apppasswords
   - Select "Mail" and "Windows Computer"
   - Google will generate a 16-character password

3. **Copy the password** (save it securely)

## Step 2: Update .env File

Edit `.env` in your project root:

```env
# Email Configuration
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=xxxx xxxx xxxx xxxx  # 16-character app password from Step 1
EMAIL_SERVICE=gmail
```

### Alternative: Using Other Email Services

If using Outlook, Yahoo, etc., update accordingly:

```env
# For Outlook
EMAIL_SERVICE=outlook
EMAIL_USER=your-email@outlook.com
EMAIL_PASSWORD=your-password

# For Yahoo
EMAIL_SERVICE=yahoo
EMAIL_USER=your-email@yahoo.com
EMAIL_PASSWORD=your-password
```

## Step 3: Register Admin Email in Database

The system comes with a sample admin:
- **Email:** `admin@college.com`
- **Status:** Active

### To Add More Admins:

Run this query in your SQLite database:

```sql
INSERT INTO admins (email, is_active) VALUES ('your-admin-email@example.com', 1);
```

Or use a database GUI tool like SQLite Browser.

## Step 4: Start the Server

```bash
npm start
```

The server should run on `http://localhost:3000`

## Step 5: Access Admin Panel

1. Go to: `http://localhost:3000/admin.html`
2. Enter your registered admin email
3. Click "Request OTP"
4. Check your email for the OTP (valid for 10 minutes)
5. Enter the 6-digit OTP
6. You'll be logged into the admin dashboard

## API Endpoints

### Request OTP
```
POST /api/admin/request-otp
Content-Type: application/json

{
  "email": "admin@college.com"
}

Response:
{
  "message": "OTP sent to your email",
  "email": "admin@college.com"
}
```

### Verify OTP
```
POST /api/admin/verify-otp
Content-Type: application/json

{
  "email": "admin@college.com",
  "otp": "123456"
}

Response:
{
  "message": "Admin login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### Admin Protected Routes
Add the token to Authorization header:

```
GET /api/admin/messages
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Features

✅ **Secure OTP-based login** - No password exposure
✅ **10-minute OTP expiry** - Prevents replay attacks  
✅ **Email verification** - Only registered admins can login
✅ **JWT tokens** - Secure session management
✅ **Database persistence** - OTP history maintained for audit

## Troubleshooting

### "Admin email not found"
- Ensure your email is registered in the `admins` table
- Check that `is_active` is set to 1

### "Failed to send OTP email"
- Verify `EMAIL_USER` and `EMAIL_PASSWORD` in `.env`
- For Gmail: Make sure you used the 16-character **App Password**, not your regular password
- Check that 2-Factor Authentication is enabled on Gmail
- Ensure Less secure app access is allowed (if not using App Password)

### "OTP has expired"
- OTP is valid for 10 minutes only
- Request a new OTP

### Email not received
- Check spam/junk folder
- Wait 1-2 minutes for email delivery
- Verify email address is correct
- Check server logs for errors

## Security Best Practices

1. **Never share your app password** - Treat it like a password
2. **Rotate passwords periodically** - Generate new app passwords
3. **Use strong email passwords** - Enable 2FA on your email account
4. **Keep .env file private** - Don't commit it to version control
5. **Use HTTPS in production** - Send tokens over encrypted connections

## Future Enhancements

- [ ] WhatsApp OTP delivery
- [ ] SMS OTP via Twilio
- [ ] Biometric authentication
- [ ] OAuth2 integration with Google/Microsoft
- [ ] Two-factor authentication optional settings

---

**Questions?** Check server logs for detailed error messages:
```bash
npm start
# Look for console output with error details
```
