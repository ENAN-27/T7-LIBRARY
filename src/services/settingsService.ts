import { doc, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { callNetlifyApi } from './netlifyApi';
import { SiteCmsContent, SiteSettings } from '../types';

export async function saveSiteSettings(data: Partial<SiteSettings>): Promise<void> {
  await setDoc(doc(db, 'settings', 'general'), data, { merge: true });
}

export async function saveSiteCms(data: Partial<SiteCmsContent>): Promise<void> {
  await setDoc(doc(db, 'settings', 'cms'), data, { merge: true });
}

export async function grantOrRevokeAdmin(targetEmail: string, isAdmin: boolean) {
  return callNetlifyApi('setAdminRole', { targetEmail, isAdmin });
}

export async function suspendOrRestoreCustomer(targetUid: string, suspend: boolean) {
  return callNetlifyApi('toggleUserSuspension', { targetUid, suspend });
}

export async function revokeOrRestoreCustomerBook(
  userId: string,
  bookId: string,
  revoke: boolean
) {
  return callNetlifyApi('toggleBookAccess', { userId, bookId, revoke });
}