// Firestore Database Helper Functions

// Create a new document
async function createDocument(collection, data) {
  try {
    const docRef = await db.collection(collection).add({
      ...data,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      userId: auth.currentUser?.uid || null
    });
    console.log('Document created with ID:', docRef.id);
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error creating document:', error);
    return { success: false, error: error.message };
  }
}

// Get a document by ID
async function getDocument(collection, documentId) {
  try {
    const doc = await db.collection(collection).doc(documentId).get();
    if (doc.exists) {
      return { success: true, data: { id: doc.id, ...doc.data() } };
    } else {
      return { success: false, error: 'Document not found' };
    }
  } catch (error) {
    console.error('Error getting document:', error);
    return { success: false, error: error.message };
  }
}

// Update a document
async function updateDocument(collection, documentId, data) {
  try {
    await db.collection(collection).doc(documentId).update({
      ...data,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    console.log('Document updated:', documentId);
    return { success: true };
  } catch (error) {
    console.error('Error updating document:', error);
    return { success: false, error: error.message };
  }
}

// Delete a document
async function deleteDocument(collection, documentId) {
  try {
    await db.collection(collection).doc(documentId).delete();
    console.log('Document deleted:', documentId);
    return { success: true };
  } catch (error) {
    console.error('Error deleting document:', error);
    return { success: false, error: error.message };
  }
}

// Get all documents from a collection
async function getAllDocuments(collection, limit = 100) {
  try {
    const snapshot = await db.collection(collection).limit(limit).get();
    const documents = [];
    snapshot.forEach(doc => {
      documents.push({ id: doc.id, ...doc.data() });
    });
    return { success: true, data: documents };
  } catch (error) {
    console.error('Error getting documents:', error);
    return { success: false, error: error.message };
  }
}

// Query documents with conditions
async function queryDocuments(collection, conditions = []) {
  try {
    let query = db.collection(collection);
    
    // Apply conditions
    // Example: [{ field: 'age', operator: '>', value: 18 }]
    conditions.forEach(condition => {
      query = query.where(condition.field, condition.operator, condition.value);
    });
    
    const snapshot = await query.get();
    const documents = [];
    snapshot.forEach(doc => {
      documents.push({ id: doc.id, ...doc.data() });
    });
    
    return { success: true, data: documents };
  } catch (error) {
    console.error('Error querying documents:', error);
    return { success: false, error: error.message };
  }
}

// Listen to real-time updates on a collection
function listenToCollection(collection, callback, conditions = []) {
  let query = db.collection(collection);
  
  // Apply conditions
  conditions.forEach(condition => {
    query = query.where(condition.field, condition.operator, condition.value);
  });
  
  return query.onSnapshot((snapshot) => {
    const documents = [];
    snapshot.forEach(doc => {
      documents.push({ id: doc.id, ...doc.data() });
    });
    callback(documents);
  }, (error) => {
    console.error('Error listening to collection:', error);
    callback({ error: error.message });
  });
}

// Listen to real-time updates on a document
function listenToDocument(collection, documentId, callback) {
  return db.collection(collection).doc(documentId).onSnapshot((doc) => {
    if (doc.exists) {
      callback({ id: doc.id, ...doc.data() });
    } else {
      callback({ error: 'Document not found' });
    }
  }, (error) => {
    console.error('Error listening to document:', error);
    callback({ error: error.message });
  });
}
