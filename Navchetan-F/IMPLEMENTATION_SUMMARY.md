# ✅ Admin OTP Authentication - Implementation Summary

## What Was Implemented

You now have a complete **OTP-based admin authentication system** for your college events portal.

### Changes Made:

#### 1. **Database Updates** (`db.js`)
- ✅ Added `admins` table - Stores registered admin emails
- ✅ Added `admin_otp` table - Tracks OTP requests with expiry
- ✅ Added sample admin: `admin@college.com`

#### 2. **Email Service** (NEW: `email-service.js`)
- ✅ Sends OTP emails with HTML formatting
- ✅ Generates random 6-digit OTPs
- ✅ Uses Nodemailer with Gmail/SMTP support

#### 3. **Admin Routes** (`routes/admin.js`)
- ✅ `POST /api/admin/request-otp` - Send OTP to email
- ✅ `POST /api/admin/verify-otp` - Verify OTP & return JWT token
- ✅ `GET /api/admin/messages` - Protected route (requires token)
- ✅ `PUT /api/admin/messages/:id` - Update message status
- ✅ `GET /api/admin/stats` - Dashboard statistics

#### 4. **Frontend** (`admin.html`)
- ✅ Two-step login interface
  - Step 1: Email input → Request OTP
  - Step 2: OTP input → Verify & Login
- ✅ Real-time feedback messages
- ✅ Token-based session management

#### 5. **Configuration** (`.env`)
- ✅ Added email service credentials:
  - `EMAIL_USER` - Admin email address
  - `EMAIL_PASSWORD` - App-specific password
  - `EMAIL_SERVICE` - Service type (gmail, outlook, yahoo, etc.)

#### 6. **Dependencies**
- ✅ Installed `nodemailer` for email delivery

---

## 🚀 Quick Start

### 1. Configure Gmail (Required)
```
1. Go to: https://myaccount.google.com/security
2. Enable 2-Step Verification
3. Go to: https://myaccount.google.com/apppasswords
4. Generate app password (Gmail will give 16 chars)
5. Add to .env:
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASSWORD=xxxx xxxx xxxx xxxx
```

### 2. Start Server
```bash
npm start
```

### 3. Access Admin Panel
```
URL: http://localhost:3000/admin.html
Email: admin@college.com
```

---

## 📧 How It Works

```
User Flow:
1. Admin enters email → Click "Request OTP"
   ↓
2. System checks if email is registered in `admins` table
   ↓
3. OTP generated (6 digits) + stored in `admin_otp` table
   ↓
4. Email sent with OTP (valid for 10 minutes)
   ↓
5. Admin enters OTP → Click "Verify OTP"
   ↓
6. System validates OTP (not expired, correct)
   ↓
7. JWT token generated + returned to frontend
   ↓
8. Admin dashboard loads with token in header
```

---

## 🔐 Security Features

- ✅ No hardcoded passwords
- ✅ OTP expires after 10 minutes
- ✅ One-time use tokens
- ✅ JWT-based sessions
- ✅ Bcrypt password hashing (for future use)
- ✅ Email-based verification
- ✅ CORS protection
- ✅ SQL injection prevention (parameterized queries)

---

## 📱 API Examples

### Request OTP
```bash
curl -X POST http://localhost:3000/api/admin/request-otp \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@college.com"}'
```

**Response:**
```json
{
  "message": "OTP sent to your email",
  "email": "admin@college.com"
}
```

### Verify OTP
```bash
curl -X POST http://localhost:3000/api/admin/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@college.com", "otp": "123456"}'
```

**Response:**
```json
{
  "message": "Admin login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### Access Protected Route
```bash
curl -X GET http://localhost:3000/api/admin/messages \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## ➕ Add More Admins

### Via SQL:
```sql
INSERT INTO admins (email, is_active) VALUES ('newadmin@college.com', 1);
```

### Via Node Script:
```javascript
const db = require('./db');
db.run(
  'INSERT INTO admins (email, is_active) VALUES (?, ?)',
  ['newadmin@college.com', 1]
);
```

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| "Admin email not found" | ADD email to `admins` table in database |
| Email not received | Check spam folder, wait 1-2 min, verify `EMAIL_USER` & `EMAIL_PASSWORD` |
| "Failed to send OTP" | Ensure Gmail app password is correct (16 chars, not regular password) |
| "OTP has expired" | Request new OTP (valid for 10 minutes only) |
| "Invalid OTP" | Double-check entered OTP, case-sensitive if alphanumeric |

---

## 📚 Files Modified/Created

| File | Status | Changes |
|------|--------|---------|
| `db.js` | Modified | Added admin & OTP tables |
| `routes/admin.js` | Modified | Replaced with OTP authentication |
| `admin.html` | Modified | Updated login form & JS logic |
| `.env` | Modified | Added email config |
| `email-service.js` | **NEW** | Email delivery service |
| `ADMIN_OTP_SETUP.md` | **NEW** | Detailed setup guide |
| `package.json` | Modified | Added nodemailer dependency |

---

## 🎯 Next Steps (Optional)

1. **Customize Email Template** - Edit HTML in `email-service.js`
2. **Change OTP Expiry** - Modify time in `routes/admin.js` (line with `10 * 60 * 1000`)
3. **Add SMS OTP** - Use Twilio integration
4. **Change OTP Length** - Modify generation logic in `email-service.js`
5. **Deploy to Production** - Use environment variables for sensitive data
6. **Add Activity Logging** - Track login attempts in database
7. **Rate Limiting** - Prevent brute force OTP requests

---

## ✨ Features Ready for Use

- ✅ Admin login via OTP
- ✅ View all contact messages
- ✅ Update message status
- ✅ View dashboard statistics
- ✅ Logout functionality
- ✅ Session management
- ✅ Email delivery

---

**Everything is ready! Test it now at:** `http://localhost:3000/admin.html`
