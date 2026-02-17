// Firebase Configuration
// Replace this with your actual Firebase config from Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyAOKFbg53nYPrvzwE4LVNjHYsJAVxZHXU0",
  authDomain: "navchetan-4cca4.firebaseapp.com",
  projectId: "navchetan-4cca4",
  storageBucket: "navchetan-4cca4.firebasestorage.app",
  messagingSenderId: "53039520359",
  appId: "1:53039520359:web:f54b1e380697d9fdf992c2",
  measurementId: "G-DV3B808Q09"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();
const analytics = firebase.analytics();

// Export for use in other files
window.firebaseApp = {
  auth,
  db,
  storage,
  analytics
};

console.log("Firebase initialized successfully!");
