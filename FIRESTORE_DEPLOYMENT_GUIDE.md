# Firestore Migration & Cloud Functions Deployment Guide

## Overview
This guide walks through migrating your SQLite database to Firestore and deploying the backend to Firebase Cloud Functions for maximum security and scalability.

---

## Phase 1: Pre-Migration Setup

### Step 1: Install Firebase CLI
```bash
npm install -g firebase-tools
firebase login
firebase init functions
```

### Step 2: Download Firebase Service Account
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **navchetan-4cca4**
3. Project Settings → Service Accounts
4. Click "Generate New Private Key"
5. Save as `serviceAccountKey.json` in your project root

### Step 3: Set Environment Variable
```powershell
# Windows PowerShell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\serviceAccountKey.json"

# Verify it's set
echo $env:GOOGLE_APPLICATION_CREDENTIALS
```

---

## Phase 2: Firestore Migration

### Step 1: Install Migration Dependencies
```bash
cd c:\Users\Kashish Mehrotra\Downloads\navchetan_B
npm install firebase-admin
```

### Step 2: Run Migration Script
```bash
node migrate-to-firestore.js
```

**It will:**
- ✅ Copy all users from SQLite to Firestore `users` collection
- ✅ Copy all admin logs to Firestore `admin_logs` collection
- ✅ Copy all events, clubs, workshops
- ✅ Preserve all timestamps and relationships
- ✅ Keep passwords fully hashed with bcrypt

**Expected Output:**
```
🚀 Starting SQLite to Firestore migration...

📝 Migrating users...
✅ Migrated 2 users

📝 Migrating admin logs...
✅ Migrated 0 admin logs

📝 Migrating events...
✅ Migrated 3 events

📝 Migrating clubs...
✅ Migrated 4 clubs

📝 Migrating workshops...
✅ Migrated 3 workshops

✨ Migration complete!
```

### Step 3: Verify Migration in Firebase Console
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select **navchetan-4cca4** project
3. Go to **Firestore Database**
4. You should see:
   - ✅ `users` collection with your admin account
   - ✅ `admin_logs` collection
   - ✅ `events`, `clubs`, `workshops` collections

---

## Phase 3: Update Cloud Functions

### Step 1: Copy Firestore Files to Functions Directory
```bash
# Copy all Firestore-specific files
cp firestore-db.js functions/
cp public/routes/admin-auth-firestore.js functions/routes/
cp public/middleware/admin-auth-firestore.js functions/middleware/
cp public/utils/admin-logger-firestore.js functions/utils/
```

### Step 2: Update functions/package.json
Replace `functions/package.json` with the contents from `functions/package-firestore.json`

Or manually add these dependencies:
```json
{
  "dependencies": {
    "firebase-admin": "^12.0.0",
    "firebase-functions": "^4.5.0",
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "jsonwebtoken": "^9.1.2",
    "bcryptjs": "^2.4.3",
    "express-rate-limit": "^6.7.0"
  }
}
```

### Step 3: Update functions/index.js
Replace content with `functions/index-cf-production.js`

Or manually update to use Express and register admin auth routes:
```javascript
const admin = require("firebase-admin");
const express = require("express");
const functions = require("firebase-functions");

admin.initializeApp();
const app = express();
app.use(express.json());
app.use(cors({ origin: true }));

// Import and use admin auth routes
const adminAuthRoutes = require("./routes/admin-auth-firestore");
app.use("/api/auth", adminAuthRoutes);

exports.api = functions.https.onRequest(app);
```

### Step 4: Install Dependencies
```bash
cd functions
npm install
```

---

## Phase 4: Deploy to Cloud Functions

### Step 1: Deploy Functions
```bash
firebase deploy --only functions
```

**It will:**
- ✅ Validate JavaScript
- ✅ Build and compile your functions
- ✅ Deploy to Firebase Cloud Functions
- ✅ Assign a URL endpoint

**Expected Output:**
```
✅ deployed to Cloud Functions.

Function URL (your-project-region-project-id.cloudfunctions.net):
   api: https://us-central1-navchetan-4cca4.cloudfunctions.net/api
```

### Step 2: Get Your Cloud Functions URL
Find the API URL from the deploy output. It will be:
```
https://[REGION]-navchetan-4cca4.cloudfunctions.net/api
```

---

## Phase 5: Update Frontend Configuration

### Step 1: Update API Base URL
In your frontend code, change API calls from:
```javascript
// OLD (Local)
const API_BASE = "http://localhost:3000/api";

// NEW (Cloud Functions)
const API_BASE = "https://[YOUR-REGION]-navchetan-4cca4.cloudfunctions.net/api";
```

### Step 2: Update admin.html
Update the admin login to use the new endpoint:
```javascript
const response = await fetch(
    "https://[YOUR-REGION]-navchetan-4cca4.cloudfunctions.net/api/auth/admin-login",
    {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    }
);
```

### Step 3: Deploy Frontend to Firebase Hosting
```bash
firebase deploy --only hosting
```

---

## Phase 6: Set Up Firestore Security Rules

### Step 1: Update Firestore Rules
Go to Firebase Console → Firestore Database → Rules

Replace with:
```rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection - admin only
    match /users/{userId} {
      allow read, write: if request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.is_admin == true;
      allow read: if request.auth.uid == userId; // Users can read their own data
    }

    // Admin logs - admin only
    match /admin_logs/{logId} {
      allow read: if request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.is_admin == true;
      allow write: if false; // Cloud Functions writes only
    }

    // Public collections
    match /events/{eventId} {
      allow read: if true;
      allow write: if request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.is_admin == true;
    }

    match /clubs/{clubId} {
      allow read: if true;
      allow write: if request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.is_admin == true;
    }

    match /workshops/{workshopId} {
      allow read: if true;
      allow write: if request.auth != null && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.is_admin == true;
    }
  }
}
```

---

## Phase 7: Testing

### Test 1: Admin Login
```bash
curl -X POST "https://[REGION]-navchetan-4cca4.cloudfunctions.net/api/auth/admin-login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@navchetan.com","password":"admin@123"}'
```

Expected Response:
```json
{
  "message": "Admin login successful",
  "token": "eyJhbGc...",
  "user": {
    "id": "admin-1",
    "email": "admin@navchetan.com",
    "full_name": "Admin User",
    "role": "super-admin"
  }
}
```

### Test 2: Protected Endpoint
```bash
curl -X GET "https://[REGION]-navchetan-4cca4.cloudfunctions.net/api/admin/logs" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Test 3: Browser Test
1. Go to `https://navchetan-4cca4.web.app/admin.html`
2. Enter credentials:
   - Email: `admin@navchetan.com`
   - Password: `admin@123`
3. Should see: ✅ Login successful → Dashboard loads

---

## Troubleshooting

### Issue: Migration script fails with "GOOGLE_APPLICATION_CREDENTIALS not set"
**Solution:**
```bash
# Windows
set GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\serviceAccountKey.json
node migrate-to-firestore.js

# PowerShell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\serviceAccountKey.json"
node migrate-to-firestore.js
```

### Issue: Cloud Functions deployment fails with "Dependencies not installed"
**Solution:**
```bash
cd functions
rm -r node_modules package-lock.json
npm install
firebase deploy --only functions
```

### Issue: "Invalid credentials" on Cloud Functions but works locally
**Solution:**
1. Verify user exists in Firestore
2. Check that password hash is identical
3. Ensure JWT_SECRET environment variable is set:
   ```bash
   firebase functions:config:set jwt.secret="your-secret-key"
   ```

### Issue: CORS errors on frontend
**Solution:**
1. Ensure CORS is enabled in Cloud Functions:
   ```javascript
   app.use(cors({ origin: true })); // Allow all origins (not for production)
   ```
2. Or allow specific origins:
   ```javascript
   app.use(cors({ origin: "https://navchetan-4cca4.web.app" }));
   ```

---

## Production Checklist

- [ ] ✅ SQLite data migrated to Firestore
- [ ] ✅ Cloud Functions deployed
- [ ] ✅ Frontend updated with new API endpoint
- [ ] ✅ Frontend deployed to Firebase Hosting
- [ ] ✅ Firestore security rules configured
- [ ] ✅ JWT_SECRET changed in production
- [ ] ✅ Admin credentials changed from defaults
- [ ] ✅ HTTPS enabled (automatic with Firebase)
- [ ] ✅ Admin login tested on production
- [ ] ✅ Rate limiting verified
- [ ] ✅ Audit logs accessible

---

## Rollback Plan

If you need to rollback to local SQLite:
```bash
# Stop Cloud Functions
firebase functions:delete api --region=YOUR_REGION

# Switch backend back to local server.js
npm start

# Restore public/package.json if needed
```

---

## Performance & Costs

### Firebase Pricing (As of 2026)
- **Firestore Read**: $0.06 per 100,000 reads
- **Firestore Write**: $0.18 per 100,000 writes
- **Cloud Functions**: Free tier includes 2M invocations/month
- **Hosting**: Free tier includes 1GB storage + 10GB bandwidth/month

### Estimated Monthly Cost (Small App)
- ~5,000 logins × 3 reads = $0.01
- ~500 CRUD operations × 5 writes = $0.05
- Cloud Functions: **FREE** (under 2M invocations)
- Hosting: **FREE** (under 1GB)
- **Total: ~$0.10/month for database**

---

## Next Steps

1. ✅ Complete migration to Firestore
2. ✅ Deploy to Cloud Functions
3. 🔜 Set up automated backups
4. 🔜 Configure logging and monitoring
5. 🔜 Add 2-factor authentication
6. 🔜 Enable API key restrictions
