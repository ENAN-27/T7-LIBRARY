import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../config/firebase';

export function uploadFileWithProgress(
  path: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ downloadUrl: string; storagePath: string }> {
  return new Promise((resolve, reject) => {
    const storageRef = ref(storage, path);
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type
    });

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        if (onProgress) onProgress(pct);
      },
      (error) => reject(error),
      async () => {
        // For private_books/, getDownloadURL won't be exposed publicly; we store storagePath
        if (path.startsWith('private_books/')) {
          resolve({ downloadUrl: '', storagePath: path });
        } else {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve({ downloadUrl: url, storagePath: path });
        }
      }
    );
  });
}