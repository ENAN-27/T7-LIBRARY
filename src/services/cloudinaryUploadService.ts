import { callNetlifyApi } from './netlifyApi';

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

export async function uploadBookImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Only JPG, PNG, and WEBP images are supported.');
  }
  if (!file.size || file.size > 5 * 1024 * 1024) {
    throw new Error('Each image must be nonempty and 5 MB or smaller.');
  }

  const signature = await callNetlifyApi<CloudinarySignature>('getCloudinaryUploadSignature');
  if (!signature?.cloudName || !signature.apiKey || !signature.timestamp || !signature.folder || !signature.signature) {
    throw new Error('The upload authorization returned an incomplete response. Please try again.');
  }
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
    request.timeout = 90_000;
    request.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onerror = () => reject(new Error('Image hosting network error. Please try again.'));
    request.ontimeout = () => reject(new Error('Image upload timed out. Please try again.'));
    request.onload = () => {
      let result: CloudinaryUploadResult;
      try {
        result = JSON.parse(request.responseText) as CloudinaryUploadResult;
      } catch {
        reject(new Error('Image hosting returned an unreadable response.'));
        return;
      }
      if (request.status < 200 || request.status >= 300 || !result.secure_url?.startsWith('https://')) {
        reject(new Error(result.error?.message || 'Image upload failed.'));
        return;
      }
      resolve(result.secure_url);
    };
    request.send(form);
  });
}
