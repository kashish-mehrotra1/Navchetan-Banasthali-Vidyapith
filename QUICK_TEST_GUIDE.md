# 🧪 Firebase Migration - Quick Testing Guide

## Test It Right Now! (5 minutes)

### Step 1: Start Firebase Emulator
```bash
cd c:\Users\Kashish Mehrotra\Downloads\navchetan_B

firebase emulators:start --only functions,firestore,hosting
```

You should see:
```
✔  Hub emulator started at http://localhost:4400
✔  Functions emulator started at 
✔  Firestore emulator started at
✔  Hosting emulator started at http://localhost:5000
✔  Emulator UI started at http://localhost:4000
```

### Step 2: Open Admin Panel
Open in browser:
```
http://localhost:5000/admin.html
```

Or use Hosting emulator:
```
http://localhost:5000/
→ Find admin.html link
```

### Step 3: Test OTP Login

**Enter Email:**
- Email: `admin@college.com`
- Click "Request OTP"
- Should see: ✅ "OTP sent to your email!"

**Get OTP:**
- Open Emulator UI: http://localhost:4000
- Go to "Firestore" tab
- Find collection: `admin_otp`
- Document: `admin@college.com`
- Copy the `otp` field value (should be 6 digits)

**Verify OTP:**
- Paste the OTP into the admin panel
- Click "Verify OTP"
- Should see: ✅ "Login successful! Loading dashboard..."

**Success! 🎉**
- You're now logged into the admin dashboard
- The token is saved in browser's localStorage

### Step 4: Verify Firestore Collections

Go to Emulator UI: http://localhost:4000

Check these collections exist:
- ✅ `admins` - with `admin@college.com`
- ✅ `admin_otp` - with OTP records
- ✅ `users` - with sample users
- ✅ `admin_logs` - with login history

---

## 🔍 What's Happening Behind the Scenes

### Request OTP Flow:
```
1. You enter: admin@college.com
2. Cloud Function checks: Does admin exist in Firestore?
3. YES → Generate 6-digit OTP
4. Store in Firestore (expires in 10 min)
5. Send email via SendGrid (skipped in emulator)
6. Display OTP in console/logs for testing
```

### Verify OTP Flow:
```
1. You enter: OTP code
2. Cloud Function checks: Is OTP valid?
3. Is it expired? No
4. Is it correct? Yes
5. Mark as used
6. Generate JWT token
7. Return token to frontend
8. Frontend saves to localStorage
9. Dashboard loads ✅
```

---

## 🧬 API Endpoints You're Testing

### Endpoint 1: Request OTP
```
POST http://localhost:5001/navchetan-4cca4/us-central1/api/admin/request-otp

Request:
{
  "email": "admin@college.com"
}

Response:
{
  "message": "OTP sent to your email",
  "email": "admin@college.com"
}
```

### Endpoint 2: Verify OTP
```
POST http://localhost:5001/navchetan-4cca4/us-central1/api/admin/verify-otp

Request:
{
  "email": "admin@college.com",
  "otp": "123456"
}

Response:
{
  "message": "Admin login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "email": "admin@college.com",
  "admin": {
    "id": "admin-1",
    "email": "admin@college.com",
    "name": "Admin User"
  }
}
```

---

## 🛠️ Testing Scenarios

### Scenario 1: Successful Login ✅
```
Email: admin@college.com
OTP: [copy from Firestore]
Result: Dashboard loads
Token: Saved in localStorage
```

### Scenario 2: Wrong OTP ❌
```
Email: admin@college.com
OTP: 000000 (wrong)
Result: "Invalid OTP" error
Retry: 2 more times allowed
```

### Scenario 3: Email Not Found ❌
```
Email: nonexistent@example.com
Result: "Admin email not found or inactive" error
Solution: Add email to admins collection in Firestore
```

### Scenario 4: OTP Expired ❌
```
Action: Wait 10+ minutes after requesting OTP
Result: "OTP has expired" error
Solution: Request new OTP
```

---

## 📊 Monitor Real-Time in Emulator UI

### Go to: http://localhost:4000

#### Firestore Tab
- See all collections
- View/edit documents
- Watch real-time updates

#### Functions Tab
- See function invocations
- Check request/response
- View execution logs

#### Database Tab
- Real-time data changes
- Collection browser

---

## 🐛 Debugging Tips

### See Console Logs
```bash
# Terminal where you ran emulator
# Look for:
# ✅ OTP sent to admin@college.com
# ✅ OTP verified successfully
# ✨ Admin action logged
```

### Check Browser Console
```javascript
// Open browser DevTools (F12)
// Go to Console tab
// Look for API responses:
console.log('Response:', response.json())
```

### Test API with Curl
```bash
# Request OTP
curl -X POST http://localhost:5001/navchetan-4cca4/us-central1/api/admin/request-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@college.com"}'

# Verify OTP
curl -X POST http://localhost:5001/navchetan-4cca4/us-central1/api/admin/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@college.com","otp":"123456"}'
```

---

## 🔄 Common Testing Flows

### Test 1: Clean Login (5 min)
```
1. Open admin.html
2. Enter admin@college.com
3. Copy OTP from Firestore Emulator
4. Enter OTP
5. Check: Dashboard loads
6. Check: localStorage has 'adminToken'
7. ✅ PASS
```

### Test 2: Rate Limiting (10 min)
```
1. Request OTP 4 times quickly
2. 5th request should be blocked
3. Wait 5 minutes
4. Try again
5. ✅ PASS
```

### Test 3: Token Validation (5 min)
```
1. Login successfully
2. Get token from localStorage
3. Test: GET /api/admin/verify-admin
4. Include token in Authorization header
5. Should return valid token
6. ✅ PASS
```

### Test 4: Error Handling (5 min)
```
1. Try wrong OTP 3 times
2. 4th attempt should fail
3. Try expired OTP
4. Try non-existent email
5. All should return proper errors
6. ✅ PASS
```

---

## 📋 Checklist: Cloud Functions Migration

- [ ] Emulator starts without errors
- [ ] Admin panel loads at http://localhost:5000/admin.html
- [ ] Firestore collections created (admins, admin_otp, users)
- [ ] OTP generated and stored in Firestore
- [ ] OTP login works end-to-end
- [ ] Token saved to localStorage
- [ ] Dashboard displays protected content
- [ ] Logout works
- [ ] Rate limiting works
- [ ] All errors handled gracefully

---

## 🎓 Next Steps After Testing

### ✅ Local Testing Complete
1. Stop emulator: `Ctrl+C`

### 🚀 Ready for Deployment
1. Set up SendGrid API key
2. Configure Firebase environment variables
3. Deploy: `firebase deploy`
4. Test production endpoints
5. Monitor Cloud Functions logs

### 📚 Additional Testing
- Test with different admin emails
- Test with multiple users
- Test with real SendGrid emails
- Load testing (many simultaneous requests)

---

## ⚠️ Important Notes

### Emulator Behavior
- Emails are NOT sent (development mode)
- OTP is visible in Firestore Emulator UI
- No real SendGrid usage
- Data is temporary (cleared after emulator stops)

### Production Behavior
- Emails ARE sent (via SendGrid)
- OTP sent to actual email inbox
- Real Firestore database (persists)
- Rate limiting enforced
- JWT tokens valid for 24 hours

### Switching to Production
- Change `API_BASE_URL` in admin.html (auto-detects)
- Set `SENDGRID_API_KEY` in Firebase
- Deploy with: `firebase deploy`

---

## 🆘 If Something Goes Wrong

### Emulator won't start
```bash
# Kill port 5001
lsof -ti:5001 | xargs kill -9

# or Windows:
netstat -ano | findstr :5001
taskkill /PID <PID> /F

# Try again
firebase emulators:start
```

### Admin email not found
```bash
# Go to Firestore Emulator UI
# Manually add to admins collection:
{
  email: "admin@college.com",
  name: "Admin User",
  is_active: true,
  created_at: new Date()
}
```

### OTP not showing up
```bash
# Check in Firestore Emulator UI at http://localhost:4000
# Collections → admin_otp
# Should see document with email as key
# Check browser console for errors
```

### Clear All Data
```bash
# Stop emulator
# Delete Firestore cache:
rm -rf ~/.config/firebase/emulators
firebase emulators:start --clear-on-exit
```

---

## 📞 Need Help?

1. **Check logs**: `firebase emulators:start` (first terminal)
2. **Check browser console**: F12 → Console
3. **Check Emulator UI**: http://localhost:4000
4. **Check Firestore**: All collections and documents
5. **Read error messages carefully** - they usually tell you what's wrong!

---

**You're ready to test! Start with Step 1 above. 🚀**
