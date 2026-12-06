import { auth } from '../config/firebase';

type CloudinarySignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
};

type CloudinaryUploadResult = {
  secure_url?: string;
  error?: { message?: string };
};

async function getUploadSignature(): Promise<CloudinarySignature> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to upload images.');

  const token = await user.getIdToken();
  const response = await fetch('/.netlify/functions/api', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ action: 'getCloudinaryUploadSignature' })
  });

  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Could not authorize image upload.');
  return result.data as CloudinarySignature;
}

export async function uploadBookImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Only JPG, PNG, and WEBP images are supported.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Each image must be 5 MB or smaller.');
  }

  const signature = await getUploadSignature();
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', signature.apiKey);
  form.append('timestamp', String(signature.timestamp));
  form.append('folder', signature.folder);
  form.append('signature', signature.signature);

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(
      'POST',
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/image/upload`
    );
    request.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onerror = () => reject(new Error('Image hosting network error. Please try again.'));
    request.onload = () => {
      let result: CloudinaryUploadResult;
      try {
        result = JSON.parse(request.responseText) as CloudinaryUploadResult;
      } catch {
        reject(new Error('Image hosting returned an unreadable response.'));
        return;
      }
      if (request.status < 200 || request.status >= 300 || !result.secure_url) {
        reject(new Error(result.error?.message || 'Image upload failed.'));
        return;
      }
      resolve(result.secure_url);
    };
    request.send(form);
  });
}
