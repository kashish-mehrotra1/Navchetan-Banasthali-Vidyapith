// Firebase Storage Helper Functions

// Upload a file
async function uploadFile(file, path) {
  try {
    const storageRef = storage.ref();
    const fileRef = storageRef.child(path);
    
    // Upload the file
    const snapshot = await fileRef.put(file);
    
    // Get the download URL
    const downloadURL = await snapshot.ref.getDownloadURL();
    
    console.log('File uploaded successfully:', downloadURL);
    return { success: true, url: downloadURL, path: path };
  } catch (error) {
    console.error('Error uploading file:', error);
    return { success: false, error: error.message };
  }
}

// Upload file with progress tracking
function uploadFileWithProgress(file, path, onProgress) {
  return new Promise((resolve, reject) => {
    const storageRef = storage.ref();
    const fileRef = storageRef.child(path);
    const uploadTask = fileRef.put(file);
    
    uploadTask.on('state_changed',
      (snapshot) => {
        // Progress
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        console.log('Upload is ' + progress + '% done');
        if (onProgress) {
          onProgress(progress);
        }
      },
      (error) => {
        // Error
        console.error('Error uploading file:', error);
        reject({ success: false, error: error.message });
      },
      async () => {
        // Complete
        const downloadURL = await uploadTask.snapshot.ref.getDownloadURL();
        console.log('File available at', downloadURL);
        resolve({ success: true, url: downloadURL, path: path });
      }
    );
  });
}

// Delete a file
async function deleteFile(path) {
  try {
    const storageRef = storage.ref();
    const fileRef = storageRef.child(path);
    await fileRef.delete();
    console.log('File deleted successfully');
    return { success: true };
  } catch (error) {
    console.error('Error deleting file:', error);
    return { success: false, error: error.message };
  }
}

// Get download URL
async function getFileURL(path) {
  try {
    const storageRef = storage.ref();
    const fileRef = storageRef.child(path);
    const url = await fileRef.getDownloadURL();
    return { success: true, url: url };
  } catch (error) {
    console.error('Error getting file URL:', error);
    return { success: false, error: error.message };
  }
}

// Upload user profile picture
async function uploadProfilePicture(file, userId) {
  const path = `users/${userId}/profile/${file.name}`;
  return await uploadFile(file, path);
}

// Upload to public folder
async function uploadPublicFile(file, folder = 'uploads') {
  const timestamp = Date.now();
  const path = `public/${folder}/${timestamp}_${file.name}`;
  return await uploadFile(file, path);
}

// List all files in a folder
async function listFiles(folderPath) {
  try {
    const storageRef = storage.ref();
    const folderRef = storageRef.child(folderPath);
    const result = await folderRef.listAll();
    
    const files = await Promise.all(
      result.items.map(async (itemRef) => {
        const url = await itemRef.getDownloadURL();
        return {
          name: itemRef.name,
          fullPath: itemRef.fullPath,
          url: url
        };
      })
    );
    
    return { success: true, files: files };
  } catch (error) {
    console.error('Error listing files:', error);
    return { success: false, error: error.message };
  }
}
