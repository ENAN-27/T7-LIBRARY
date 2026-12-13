import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { db } from '../../db/index.ts';
import { createHomepageHandler } from '../lib/homepageHandler.ts';
import { HomepageError } from '../lib/homepageInput.ts';
import { createHomepageStore } from '../lib/homepageStore.ts';

async function authorizeAdmin(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) throw new HomepageError(401, 'Please sign in to manage homepage content.');

  const app = getApps().length ? getApp() : initializeApp({
    credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || 'null'))
  });
  const auth = getAuth(app);
  const claims = await auth.verifyIdToken(token).catch(() => null);
  if (!claims) throw new HomepageError(401, 'Your session is invalid or expired. Please sign in again.');
  if (claims.admin !== true) throw new HomepageError(403, 'Administrator privileges required.');
  const user = await auth.getUser(claims.uid).catch((error: unknown) => {
    if (error instanceof Error && 'code' in error && error.code === 'auth/user-not-found') return null;
    throw error;
  });
  const revokedAt = user?.tokensValidAfterTime ? Date.parse(user.tokensValidAfterTime) / 1000 : 0;
  if (!user || user.disabled || claims.auth_time < revokedAt) throw new HomepageError(401, 'Your session is no longer active.');
  if (user.customClaims?.admin !== true) throw new HomepageError(403, 'Administrator privileges required.');
}

export default createHomepageHandler(createHomepageStore(db), authorizeAdmin);
