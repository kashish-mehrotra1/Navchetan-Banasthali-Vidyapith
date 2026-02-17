// Authentication Helper Functions

// Sign up with email and password
async function signUp(email, password, displayName) {
  try {
    const userCredential = await auth.createUserWithEmailAndPassword(email, password);
    const user = userCredential.user;
    
    // Update profile
    await user.updateProfile({
      displayName: displayName
    });
    
    // Create user document in Firestore
    await db.collection('users').doc(user.uid).set({
      email: email,
      displayName: displayName,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      photoURL: user.photoURL || null
    });
    
    console.log('User signed up:', user.uid);
    return { success: true, user };
  } catch (error) {
    console.error('Error signing up:', error);
    return { success: false, error: error.message };
  }
}

// Sign in with email and password
async function signIn(email, password) {
  try {
    const userCredential = await auth.signInWithEmailAndPassword(email, password);
    console.log('User signed in:', userCredential.user.uid);
    return { success: true, user: userCredential.user };
  } catch (error) {
    console.error('Error signing in:', error);
    return { success: false, error: error.message };
  }
}

// Sign in with Google
async function signInWithGoogle() {
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    const result = await auth.signInWithPopup(provider);
    const user = result.user;
    
    // Create/update user document
    await db.collection('users').doc(user.uid).set({
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      lastLogin: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    
    console.log('User signed in with Google:', user.uid);
    return { success: true, user };
  } catch (error) {
    console.error('Error signing in with Google:', error);
    return { success: false, error: error.message };
  }
}

// Sign out
async function signOut() {
  try {
    await auth.signOut();
    console.log('User signed out');
    return { success: true };
  } catch (error) {
    console.error('Error signing out:', error);
    return { success: false, error: error.message };
  }
}

// Listen to authentication state changes
function onAuthStateChanged(callback) {
  auth.onAuthStateChanged((user) => {
    if (user) {
      console.log('User is signed in:', user.uid);
      callback({ isSignedIn: true, user });
    } else {
      console.log('User is signed out');
      callback({ isSignedIn: false, user: null });
    }
  });
}

// Get current user
function getCurrentUser() {
  return auth.currentUser;
}

// Send password reset email
async function sendPasswordReset(email) {
  try {
    await auth.sendPasswordResetEmail(email);
    console.log('Password reset email sent');
    return { success: true };
  } catch (error) {
    console.error('Error sending password reset:', error);
    return { success: false, error: error.message };
  }
}
