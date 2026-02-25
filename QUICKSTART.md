# 🚀 Quick Start Guide

Get your Firebase backend running in 5 minutes!

## Step 1: Install Firebase CLI
```bash
npm install -g firebase-tools
```

## Step 2: Login to Firebase
```bash
firebase login
```

## Step 3: Create Firebase Project
1. Go to https://console.firebase.google.com/
2. Click "Add Project"
3. Enter project name and create

## Step 4: Update Configuration

### Update `.firebaserc`:
Replace `your-project-id` with your actual Firebase project ID

### Update `public/js/firebase-config.js`:
1. In Firebase Console, go to Project Settings
2. Scroll to "Your apps" → Click web icon (</>)
3. Copy the config and paste it in `firebase-config.js`

## Step 5: Enable Firebase Services

In Firebase Console:
1. **Authentication** → Get Started → Enable Email/Password and Google
2. **Firestore Database** → Create database → Start in test mode
3. **Storage** → Get started → Start in test mode

## Step 6: Add Your Website Files

Move your existing HTML, CSS, and JS files to the `public/` folder:
```
public/
├── your-index.html (rename to index.html or update firebase.json)
├── css/
│   └── your-styles.css
├── js/
│   ├── your-script.js
│   ├── firebase-config.js (already there)
│   ├── firebase-auth.js (already there)
│   ├── firebase-database.js (already there)
│   └── firebase-storage.js (already there)
└── images/
```

## Step 7: Add Firebase SDK to Your HTML

Add these lines to your HTML files (before closing `</body>` tag):

```html
<!-- Firebase SDK -->
<script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-storage-compat.js"></script>

<!-- Firebase Helper Scripts -->
<script src="js/firebase-config.js"></script>
<script src="js/firebase-auth.js"></script>
<script src="js/firebase-database.js"></script>
<script src="js/firebase-storage.js"></script>

<!-- Your existing scripts -->
<script src="js/your-script.js"></script>
```

## Step 8: Deploy Security Rules
```bash
firebase deploy --only firestore:rules,storage:rules
```

## Step 9: Install Cloud Functions Dependencies
```bash
cd functions
npm install
cd ..
```

## Step 10: Deploy Everything
```bash
firebase deploy
```

## 🎉 Done!

Your website is now live at: `https://your-project-id.web.app`

## 🧪 Test Locally First (Optional)

```bash
# Test hosting locally
firebase serve

# Or use emulators
firebase emulators:start
```

## 📱 Quick Usage Examples

### Authentication:
```javascript
// Sign up
await signUp('user@example.com', 'password123', 'John Doe');

// Sign in
await signIn('user@example.com', 'password123');

// Check auth state
onAuthStateChanged(({ isSignedIn, user }) => {
  console.log(isSignedIn, user);
});
```

### Database:
```javascript
// Create data
await createDocument('posts', { title: 'Hello', content: 'World' });

// Get data
const result = await getAllDocuments('posts');

// Listen to changes
listenToCollection('posts', (data) => console.log(data));
```

### Storage:
```javascript
// Upload file
const file = document.getElementById('fileInput').files[0];
const result = await uploadFile(file, 'uploads/myfile.jpg');
console.log(result.url);
```

## 🆘 Need Help?

See the full [README.md](README.md) for detailed documentation.

## Common Issues:

**"Firebase not defined"**
→ Make sure Firebase SDK scripts are loaded before your scripts

**"Permission denied"**  
→ Check security rules or ensure user is authenticated

**"Project not found"**
→ Update `.firebaserc` with correct project ID

---

Happy coding! 🔥
