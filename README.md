# Firebase Backend Setup Guide

This project integrates Firebase as the backend for your website, providing Authentication, Firestore Database, Cloud Storage, Cloud Functions, and Hosting.

## 📋 Table of Contents
- [Prerequisites](#prerequisites)
- [Initial Setup](#initial-setup)
- [Firebase Console Setup](#firebase-console-setup)
- [Configuration](#configuration)
- [File Structure](#file-structure)
- [Integration with Your Website](#integration-with-your-website)
- [Deployment](#deployment)
- [Cloud Functions](#cloud-functions)
- [Security Rules](#security-rules)
- [Testing](#testing)

## 🔧 Prerequisites

1. **Node.js and npm**: Download from [nodejs.org](https://nodejs.org/)
2. **Firebase Account**: Create at [firebase.google.com](https://firebase.google.com/)
3. **Firebase CLI**: Install globally
   ```bash
   npm install -g firebase-tools
   ```

## 🚀 Initial Setup

### 1. Login to Firebase
```bash
firebase login
```

### 2. Initialize Firebase Project
```bash
firebase init
```

When prompted, select:
- ✅ Firestore
- ✅ Functions
- ✅ Hosting
- ✅ Storage
- ✅ Emulators (optional but recommended)

Choose "Use an existing project" and select your Firebase project.

## 🔥 Firebase Console Setup

### 1. Create a Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add Project"
3. Enter project name
4. Enable Google Analytics (optional)
5. Create project

### 2. Enable Authentication
1. In Firebase Console, go to **Authentication**
2. Click "Get Started"
3. Enable sign-in methods you need:
   - Email/Password
   - Google
   - Others as needed

### 3. Create Firestore Database
1. Go to **Firestore Database**
2. Click "Create database"
3. Start in **test mode** (you'll use custom rules we provided)
4. Choose a location

### 4. Enable Storage
1. Go to **Storage**
2. Click "Get started"
3. Start in **test mode** (you'll use custom rules we provided)

### 5. Get Firebase Configuration
1. Go to **Project Settings** (gear icon)
2. Scroll to "Your apps"
3. Click the web icon (</>) to add a web app
4. Register your app
5. Copy the configuration object

## ⚙️ Configuration

### 1. Update Firebase Project ID
Edit `.firebaserc`:
```json
{
  "projects": {
    "default": "your-actual-project-id"
  }
}
```

### 2. Add Firebase Config to Your Website
Edit `public/js/firebase-config.js` and replace the placeholder values:
```javascript
const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "your-messaging-sender-id",
  appId: "your-app-id",
  measurementId: "your-measurement-id"
};
```

## 📁 File Structure

```
navchetan_B/
├── public/                      # Your website files go here
│   ├── index.html              # Example Firebase integration
│   ├── js/
│   │   ├── firebase-config.js  # Firebase initialization
│   │   ├── firebase-auth.js    # Authentication helpers
│   │   ├── firebase-database.js # Firestore helpers
│   │   └── firebase-storage.js # Storage helpers
│   └── ... (your HTML, CSS, JS files)
│
├── functions/                   # Cloud Functions
│   ├── index.js                # Function definitions
│   ├── package.json            # Function dependencies
│   └── .eslintrc.js            # Linting configuration
│
├── firebase.json               # Firebase configuration
├── .firebaserc                 # Project aliases
├── firestore.rules             # Database security rules
├── firestore.indexes.json      # Database indexes
├── storage.rules               # Storage security rules
└── .gitignore                  # Git ignore rules
```

## 🔗 Integration with Your Website

### 1. Move Your Existing Files
Copy your HTML, CSS, and JavaScript files to the `public/` directory:
```
public/
├── index.html (your main page)
├── about.html
├── css/
│   └── styles.css
├── js/
│   ├── main.js (your existing JS)
│   ├── firebase-config.js (new)
│   ├── firebase-auth.js (new)
│   ├── firebase-database.js (new)
│   └── firebase-storage.js (new)
└── images/
```

### 2. Add Firebase SDK to Your HTML
Add these script tags to your HTML files **before** your custom scripts:

```html
<!-- Firebase SDK -->
<script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-storage-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-analytics-compat.js"></script>

<!-- Your Firebase Scripts -->
<script src="js/firebase-config.js"></script>
<script src="js/firebase-auth.js"></script>
<script src="js/firebase-database.js"></script>
<script src="js/firebase-storage.js"></script>

<!-- Your existing scripts -->
<script src="js/main.js"></script>
```

### 3. Using Firebase in Your Code

#### Authentication Example:
```javascript
// Check if user is signed in
onAuthStateChanged(({ isSignedIn, user }) => {
  if (isSignedIn) {
    console.log('User:', user.email);
    // Show user dashboard
  } else {
    // Show login form
  }
});

// Sign up new user
const result = await signUp('user@example.com', 'password123', 'John Doe');

// Sign in existing user
const result = await signIn('user@example.com', 'password123');
```

#### Firestore Database Example:
```javascript
// Create a document
await createDocument('posts', {
  title: 'My First Post',
  content: 'Hello World!'
});

// Get all documents
const result = await getAllDocuments('posts');
console.log(result.data);

// Listen to real-time updates
listenToCollection('posts', (documents) => {
  console.log('Posts updated:', documents);
});
```

#### Storage Example:
```javascript
// Upload file
const fileInput = document.getElementById('fileInput');
const file = fileInput.files[0];
const result = await uploadFile(file, 'uploads/myfile.jpg');
console.log('Download URL:', result.url);

// Upload with progress
await uploadFileWithProgress(file, 'path/file.jpg', (progress) => {
  console.log('Upload progress:', progress + '%');
});
```

## 🚀 Deployment

### 1. Deploy Security Rules
```bash
firebase deploy --only firestore:rules,storage:rules
```

### 2. Deploy Cloud Functions
```bash
cd functions
npm install
cd ..
firebase deploy --only functions
```

### 3. Deploy Hosting
```bash
firebase deploy --only hosting
```

### 4. Deploy Everything
```bash
firebase deploy
```

Your website will be live at: `https://your-project-id.web.app`

## ⚡ Cloud Functions

Cloud Functions are already set up in `functions/index.js`. Example functions included:

- **helloWorld**: Simple HTTP function
- **getData**: Get data from Firestore
- **onUserCreate**: Triggered when new user document is created
- **sendNotification**: Send push notifications
- **cleanupOldData**: Clean up old data

### Calling Functions from Your Website:
```javascript
// Call a Cloud Function
const response = await fetch('https://your-region-your-project-id.cloudfunctions.net/helloWorld');
const data = await response.json();
console.log(data);
```

### Adding New Functions:
Edit `functions/index.js` and add your function:
```javascript
exports.myNewFunction = onRequest(async (request, response) => {
  // Your code here
  response.json({ message: "Hello!" });
});
```

Then deploy:
```bash
firebase deploy --only functions
```

## 🔒 Security Rules

### Firestore Rules
Edit `firestore.rules` to customize access control:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /publicData/{document} {
      allow read: if true;  // Anyone can read
      allow write: if request.auth != null;  // Only authenticated users can write
    }
  }
}
```

### Storage Rules
Edit `storage.rules` to customize file access:
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /public/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

## 🧪 Testing

### Using Firebase Emulators (Recommended)
Test locally before deploying:

1. Start emulators:
   ```bash
   firebase emulators:start
   ```

2. Access:
   - Emulator UI: http://localhost:4000
   - Firestore: http://localhost:8080
   - Auth: http://localhost:9099
   - Functions: http://localhost:5001
   - Storage: http://localhost:9199

3. Update `firebase-config.js` to use emulators in development:
   ```javascript
   if (location.hostname === "localhost") {
     db.useEmulator("localhost", 8080);
     auth.useEmulator("http://localhost:9099");
     storage.useEmulator("localhost", 9199);
   }
   ```

### Test Your Website Locally
```bash
firebase serve
```
Visit: http://localhost:5000

## 📚 Additional Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firestore Guide](https://firebase.google.com/docs/firestore)
- [Firebase Authentication](https://firebase.google.com/docs/auth)
- [Cloud Functions](https://firebase.google.com/docs/functions)
- [Firebase Storage](https://firebase.google.com/docs/storage)

## 🐛 Troubleshooting

### Issue: "Firebase not defined"
- Make sure Firebase SDK scripts are loaded before your custom scripts

### Issue: "Permission denied"
- Check your security rules in `firestore.rules` and `storage.rules`
- Make sure user is authenticated if rules require it

### Issue: "Function not found"
- Ensure functions are deployed: `firebase deploy --only functions`
- Check function region matches your URL

### Issue: "CORS error"
- Cloud Functions need CORS enabled for web requests
- Add CORS middleware to your functions

## 📝 Next Steps

1. ✅ Set up Firebase project in console
2. ✅ Update configuration files
3. ✅ Add your website files to `public/` directory
4. ✅ Add Firebase SDK to your HTML
5. ✅ Test locally with emulators
6. ✅ Deploy to Firebase Hosting

## 🤝 Support

For issues or questions:
- Check [Firebase Documentation](https://firebase.google.com/docs)
- Visit [Stack Overflow](https://stackoverflow.com/questions/tagged/firebase)
- Post in [Firebase Community](https://firebase.google.com/community)

---

Made with 🔥 by Firebase
