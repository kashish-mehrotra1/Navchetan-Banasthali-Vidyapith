# 🚀 Firestore Migration & Cloud Functions Deployment - Quick Start

## ✅ Files Created for Firestore Deployment

### Backend - Firestore Database Layer
- ✅ `public/firestore-db.js` - Firestore database functions (replacing SQLite db.js)
- ✅ `public/middleware/admin-auth-firestore.js` - JWT verification with Firestore
- ✅ `public/routes/admin-auth-firestore.js` - Admin auth endpoints for Cloud Functions
- ✅ `public/utils/admin-logger-firestore.js` - Admin activity logging in Firestore

### Cloud Functions
- ✅ `functions/index-cf-production.js` - Express server for Cloud Functions
- ✅ `functions/package-firestore.json` - Dependencies for Cloud Functions

### Migration & Documentation
- ✅ `migrate-to-firestore.js` - Script to migrate SQLite → Firestore
- ✅ `FIRESTORE_DEPLOYMENT_GUIDE.md` - Complete deployment guide

---

## 🎯 Step-by-Step Deployment (Takes ~30 minutes)

### Step 1: Prepare Firebase Credentials (5 min)
```powershell
# 1. Go to Firebase Console → navchetan-4cca4 project
# 2. Project Settings → Service Accounts
# 3. Click "Generate New Private Key"
# 4. Save as serviceAccountKey.json in root directory

# Windows PowerShell: Set environment variable
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\Kashish Mehrotra\Downloads\navchetan_B\serviceAccountKey.json"
echo $env:GOOGLE_APPLICATION_CREDENTIALS  # Verify it's set
```

### Step 2: Migrate Data (5 min)
```powershell
cd "c:\Users\Kashish Mehrotra\Downloads\navchetan_B"
npm install firebase-admin  # If not already installed
node migrate-to-firestore.js
```

Expected output:
```
🚀 Starting SQLite to Firestore migration...
📝 Migrating users...
✅ Migrated 2 users
📝 Migrating admin logs...
✅ Migrated 0 admin logs
...
✨ Migration complete!
```

### Step 3: Update Cloud Functions (5 min)

**Option A: Using prepared files**
```powershell
# 1. Replace functions/package.json
Copy-Item functions/package-firestore.json functions/package.json -Force

# 2. Replace functions/index.js
Copy-Item functions/index-cf-production.js functions/index.js -Force

# 3. Copy Firestore modules
Copy-Item public/firestore-db.js functions/ -Force
Copy-Item public/middleware/admin-auth-firestore.js functions/middleware/ -Force
Copy-Item public/routes/admin-auth-firestore.js functions/routes/ -Force
Copy-Item public/utils/admin-logger-firestore.js functions/utils/ -Force
```

**Option B: Manual update**
- Edit `functions/package.json`: Add express, cors, jsonwebtoken, bcryptjs, express-rate-limit
- Edit `functions/index.js`: Use code from `functions/index-cf-production.js`

### Step 4: Deploy to Cloud Functions (10 min)
```powershell
cd functions
npm install
firebase deploy --only functions
```

Expected output:
```
✅ deployed to Cloud Functions.
Function URL (your-project-region-navchetan-4cca4.cloudfunctions.net):
   api: https://us-central1-navchetan-4cca4.cloudfunctions.net/api
```

**Save your API URL:** `https://[REGION]-navchetan-4cca4.cloudfunctions.net/api`

### Step 5: Update Frontend (3 min)

Find and replace in your frontend files:
```javascript
// OLD
const API_BASE = "http://localhost:3000/api";

// NEW (use your saved URL from Step 4)
const API_BASE = "https://[REGION]-navchetan-4cca4.cloudfunctions.net/api";
```

Update files:
- `public/admin.html`
- `public/script.js`
- Any other files that make API calls

### Step 6: Deploy Frontend (5 min)
```powershell
firebase deploy --only hosting
```

---

## 🧪 Quick Testing

### Test 1: Cloud Functions Health Check
```powershell
# Open in browser or PowerShell
https://[REGION]-navchetan-4cca4.cloudfunctions.net/api/health
```

Expected:
```json
{
  "status": "ok",
  "message": "College Events Portal API running on Cloud Functions",
  "timestamp": "2026-02-21T..."
}
```

### Test 2: Admin Login on Cloud Functions
```powershell
$body = @{email="admin@navchetan.com"; password="admin@123"} | ConvertTo-Json
Invoke-WebRequest -Uri "https://[REGION]-navchetan-4cca4.cloudfunctions.net/api/auth/admin-login" `
  -Method POST -ContentType "application/json" -Body $body
```

Expected:
```
Status Code: 200
Response: JWT token received (205 characters)
```

### Test 3: Browser Testing
1. Go to https://navchetan-4cca4.web.app/admin.html
2. Login with:
   - Email: `admin@navchetan.com`
   - Password: `admin@123`
3. Should see ✅ "Admin login successful" → Dashboard loads

---

## 📊 What You Get with Firestore + Cloud Functions

| Feature | SQLite | Firestore + Cloud Functions |
|---------|--------|---------------------------|
| **Security** | Basic | ✅ Enterprise-grade (Google managed) |
| **DDoS Protection** | None | ✅ Automatic by Google |
| **HTTPS** | Manual setup | ✅ Automatic with SSL |
| **Auto-scaling** | ❌ Manual | ✅ Automatic |
| **Backups** | Manual | ✅ Automatic daily |
| **Uptime SLA** | ❌ None | ✅ 99.95% guaranteed |
| **Server Management** | ❌ Your responsibility | ✅ Fully managed |
| **Cost** | $0 (local) | ✅ ~$0.10/month (small app) |
| **Admin Access** | Hardcoded | ✅ Database-driven JWT |
| **Activity Logging** | Local file | ✅ Cloud Firestore audit trail |
| **Rate Limiting** | Manual | ✅ Built-in middleware |

---

## ⚠️ Important Notes

1. **Backup SQLite before migration**
   ```powershell
   Copy-Item public/college_events.db public/college_events.db.backup
   ```

2. **Keep serviceAccountKey.json secure**
   - Don't commit to Git
   - Add to `.gitignore`
   - Keep private

3. **Change credentials in production**
   ```javascript
   // In .env for Cloud Functions
   JWT_SECRET=your-new-random-secret-not-hardcoded
   ```

4. **Update Firestore Security Rules**
   - Go to Firestore Rules
   - Replace with rules from deployment guide
   - Publish rules

5. **Monitor costs**
   - Firebase Console → Billing
   - Set budget alerts
   - Auto-scaling is safe (generous free tier)

---

## 🆘 If Something Goes Wrong

### Data Not Migrating
```powershell
# Check if credentials are set
echo $env:GOOGLE_APPLICATION_CREDENTIALS

# Check if Firestore is accessible
firebase firestore:delete users  # Test access
```

### Cloud Functions Won't Deploy
```powershell
# Clear cache and reinstall
cd functions
rm -r node_modules package-lock.json
npm install
npm run lint  # Check for errors
firebase deploy --only functions --debug
```

### Admin Login Fails on Production
1. Check user exists in Firestore: Firebase Console → users collection
2. Verify password hash is bcrypt
3. Check JWT_SECRET is set in Cloud Functions config
4. Test with `curl` command to see detailed error

---

## ✅ Verification Checklist

Before considering deployment complete:

- [ ] ✅ SQLite data migrated to Firestore (verified in Firebase Console)
- [ ] ✅ Cloud Functions deployed successfully
- [ ] ✅ API health check returns 200 OK
- [ ] ✅ Admin login works with JWT token
- [ ] ✅ Frontend API URL updated
- [ ] ✅ Frontend deployed to Firebase Hosting
- [ ] ✅ Admin dashboard loads at https://navchetan-4cca4.web.app/admin.html
- [ ] ✅ Login with test credentials works
- [ ] ✅ Activity logs visible in Firestore
- [ ] ✅ Rate limiting working (test 6 failed logins)
- [ ] ✅ HTTPS certificate valid

---

## 📞 Need Help?

If you encounter issues:
1. Check [FIRESTORE_DEPLOYMENT_GUIDE.md](FIRESTORE_DEPLOYMENT_GUIDE.md) for detailed troubleshooting
2. Test each step individually
3. Check Firebase Console Logs
4. Verify all credentials and paths are correct

**Estimated time to full production:** 30-45 minutes

Good luck! 🚀
