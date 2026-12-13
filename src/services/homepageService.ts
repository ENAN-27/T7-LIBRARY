import { auth } from '../config/firebase';
import type { HomepageContent, HomepageMutation } from '../types/homepage';

const endpoint = '/.netlify/functions/homepage';

async function read(response: Response): Promise<HomepageContent> {
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.data) throw new Error(result?.error || 'Homepage content is temporarily unavailable.');
  return result.data as HomepageContent;
}

async function adminHeaders() {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to manage homepage content.');
  return { Authorization: `Bearer ${await user.getIdToken()}`, 'Content-Type': 'application/json' };
}

export async function fetchHomepageContent(signal?: AbortSignal): Promise<HomepageContent> {
  return read(await fetch(endpoint, { signal }));
}

export async function fetchHomepageAdmin(signal?: AbortSignal): Promise<HomepageContent> {
  return read(await fetch(`${endpoint}?admin=1`, { signal, headers: await adminHeaders() }));
}

export async function saveHomepageContent(mutation: HomepageMutation): Promise<HomepageContent> {
  return read(await fetch(endpoint, { method: 'POST', headers: await adminHeaders(), body: JSON.stringify(mutation) }));
}
