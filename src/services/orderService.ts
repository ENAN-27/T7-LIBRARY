import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  updateDoc
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { callNetlifyApi } from './netlifyApi';
import { Order } from '../types';

export async function createServerOrder(bookIds: string[], couponCode?: string) {
  return callNetlifyApi<{ orderId: string; orderNumber: string; totalAmount: number; status: string }>('createOrder', { bookIds, couponCode });
}

export async function submitManualBkash(payload: {
  orderId: string;
  senderNumber: string;
  trxId: string;
  paidAmount: number;
}) {
  return callNetlifyApi('submitManualBkashPayment', payload);
}

export async function initOfficialBkash(orderId: string, callbackURL: string) {
  return callNetlifyApi<{ bkashURL: string; paymentID: string }>('initOfficialBkashPayment', { orderId, callbackURL });
}

export async function executeOfficialBkash(orderId: string, paymentID: string) {
  return callNetlifyApi<{ success: boolean; trxID?: string }>('executeOfficialBkashPayment', { orderId, paymentID });
}

export async function adminVerifyPayment(orderId: string, decision: 'APPROVE' | 'REJECT', note?: string) {
  return callNetlifyApi('verifyManualPayment', { orderId, decision, note });
}

export async function adminUpdateOrderStatus(orderId: string, status: 'CANCELLED' | 'REFUNDED', reason?: string) {
  return callNetlifyApi('updateOrderStatusAdmin', { orderId, status, reason });
}

export async function requestSecurePdfDownload(bookId: string) {
  return callNetlifyApi<{ downloadUrl: string; fileName: string; expiresInSeconds: number; delivery?: string }>('getSecurePdfDownloadUrl', { bookId });
}

export async function fetchOrderById(orderId: string): Promise<Order | null> {
  const snap = await getDoc(doc(db, 'orders', orderId));
  if (!snap.exists()) return null;
  return snap.data() as Order;
}

export async function fetchUserOrders(userId: string): Promise<Order[]> {
  const q = query(
    collection(db, 'orders'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Order);
}

export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Order);
}

export async function markNotificationRead(userId: string, notifId: string): Promise<void> {
  await updateDoc(doc(db, 'users', userId, 'notifications', notifId), { read: true });
}