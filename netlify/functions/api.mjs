import admin from 'firebase-admin';
import nodemailer from 'nodemailer';
import { createHash } from 'node:crypto';

const serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
if (!admin.apps.length) {
  if (!serviceAccountRaw) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured.');
  const serviceAccount = JSON.parse(serviceAccountRaw);
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount), projectId: serviceAccount.project_id });
}
const db = admin.firestore();
const auth = admin.auth();
const FV = admin.firestore.FieldValue;

class ApiError extends Error { constructor(status, message) { super(message); this.status = status; } }
const json = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const clean = (v) => String(v ?? '').trim();

async function userFromRequest(request) {
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new ApiError(401, 'Please sign in to continue.');
  try { return await auth.verifyIdToken(token); }
  catch { throw new ApiError(401, 'Your session is invalid or expired. Please sign in again.'); }
}
function requireAdmin(user) { if (user.admin !== true) throw new ApiError(403, 'Administrator privileges required.'); }
async function notify(uid, title, message, type = 'SYSTEM') {
  await db.collection('users').doc(uid).collection('notifications').add({ title, message, type, read: false, createdAt: FV.serverTimestamp() });
}
async function audit(user, action, targetId, details = {}) {
  await db.collection('auditLogs').add({ adminUid: user.uid, adminEmail: user.email || 'admin', action, targetId, details, createdAt: FV.serverTimestamp() });
}
async function email(to, subject, html) {
  if (!to) return false;
  const settingsSnap = await db.collection('settings').doc('general').get();
  const settings = settingsSnap.data() || {};
  const smtpHost = process.env.SMTP_HOST || settings.smtpHost;
  const smtpPort = Number(process.env.SMTP_PORT || settings.smtpPort || 587);
  const smtpUser = process.env.SMTP_USER || settings.smtpUser;
  const smtpPass = process.env.SMTP_PASS || settings.smtpPass;
  if (!smtpHost || !smtpUser || !smtpPass) return false;
  const siteName = settings.siteName || 'T7 Library';
  const transporter = nodemailer.createTransport({ host: smtpHost, port: smtpPort, secure: smtpPort === 465, auth: { user: smtpUser, pass: smtpPass } });
  await transporter.sendMail({ from: `"${siteName}" <${smtpUser}>`, to, subject, html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto"><h2>${siteName}</h2>${html}<hr><small>Digital PDF Bookstore</small></div>` });
  return true;
}
async function unlockOrderBooks(orderId, order) {
  const batch = db.batch();
  for (const item of order.items || []) {
    const purchaseRef = db.collection('users').doc(order.userId).collection('purchasedBooks').doc(item.bookId);
    batch.set(purchaseRef, { bookId: item.bookId, title: item.title, author: item.author, coverUrl: item.coverUrl || '', orderId, orderNumber: order.orderNumber, purchasedAt: FV.serverTimestamp(), downloadCount: 0, revoked: false });
    batch.set(db.collection('books').doc(item.bookId), { salesCount: FV.increment(1) }, { merge: true });
  }
  batch.set(db.collection('users').doc(order.userId), { totalSpent: FV.increment(Number(order.totalAmount) || 0), orderCount: FV.increment(1) }, { merge: true });
  await batch.commit();
}
function getDriveId(book) {
  if (book.pdfDriveFileId) return clean(book.pdfDriveFileId);
  const candidate = clean(book.pdfUrl || book.pdfLink || book.googleDriveUrl);
  const match = candidate.match(/(?:\/file\/d\/|[?&]id=)([A-Za-z0-9_-]{10,})/);
  return match?.[1] || '';
}
async function createOrder(user, data) {
  const bookIds = data.bookIds;
  if (!Array.isArray(bookIds) || !bookIds.length || bookIds.length > 25) throw new ApiError(400, 'Please select between 1 and 25 books.');
  const uniqueIds = [...new Set(bookIds.map(clean).filter(Boolean))];
  const userSnap = await db.collection('users').doc(user.uid).get();
  const userData = userSnap.data() || {};
  if (userData.isSuspended) throw new ApiError(403, 'Your account has been suspended. Contact support.');
  const snaps = await db.getAll(...uniqueIds.map(id => db.collection('books').doc(id)));
  const items = []; let subtotal = 0;
  for (const snap of snaps) {
    if (!snap.exists) throw new ApiError(404, `Book (${snap.id}) does not exist.`);
    const book = snap.data();
    if (!book.isPublished) throw new ApiError(409, `${book.title} is currently unavailable.`);
    const owned = await db.collection('users').doc(user.uid).collection('purchasedBooks').doc(snap.id).get();
    if (owned.exists && owned.data()?.revoked !== true) throw new ApiError(409, `You already own ${book.title} in My Library.`);
    const price = Number(book.price) || 0;
    const discounted = book.discountPrice != null && Number(book.discountPrice) > 0 ? Number(book.discountPrice) : price;
    const effectivePrice = Math.min(price, discounted); subtotal += effectivePrice;
    items.push({ bookId: snap.id, title: book.title, author: book.author || '', coverUrl: book.coverUrl || '', price, effectivePrice });
  }
  let discountAmount = 0, appliedCoupon = null;
  if (clean(data.couponCode)) {
    const settings = (await db.collection('settings').doc('general').get()).data() || {};
    const code = clean(data.couponCode).toUpperCase();
    if (code !== clean(settings.promoCode).toUpperCase() || !(Number(settings.promoDiscountPercent) > 0)) throw new ApiError(400, 'Invalid or expired promo code.');
    discountAmount = Math.round(subtotal * Number(settings.promoDiscountPercent) / 100); appliedCoupon = code;
  }
  const totalAmount = Math.max(0, subtotal - discountAmount);
  const orderRef = db.collection('orders').doc();
  const orderNumber = `T7-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
  const order = { orderId: orderRef.id, orderNumber, userId: user.uid, customerName: userData.displayName || user.name || 'Reader', customerEmail: user.email || userData.email || '', items, subtotal, discountAmount, appliedCoupon, totalAmount, currency: 'BDT', status: totalAmount === 0 ? 'PAID' : 'AWAITING_PAYMENT', paymentMethod: totalAmount === 0 ? 'FREE' : 'BKASH', paymentDetails: null, verificationHistory: [], createdAt: FV.serverTimestamp(), updatedAt: FV.serverTimestamp() };
  await orderRef.set(order);
  if (totalAmount === 0) await unlockOrderBooks(orderRef.id, order);
  else {
    await notify(user.uid, 'Order Created', `Order ${orderNumber} (৳${totalAmount}) is awaiting your bKash payment.`, 'ORDER');
    await email(order.customerEmail, `Order Created: ${orderNumber} — T7 Library`, `<p>Hi ${order.customerName},</p><p>Your order <b>${orderNumber}</b> for ৳${totalAmount} has been created. Submit your bKash Transaction ID after payment.</p>`).catch(console.error);
  }
  return { orderId: orderRef.id, orderNumber, totalAmount, status: order.status };
}
async function submitManualPayment(user, data) {
  const { orderId, paidAmount } = data; const phone = clean(data.senderNumber); const trx = clean(data.trxId).toUpperCase();
  if (!orderId || !phone || !trx) throw new ApiError(400, 'Order ID, sender number, and Transaction ID are required.');
  if (!/^01[3-9]\d{8}$/.test(phone)) throw new ApiError(400, 'Enter a valid 11-digit Bangladeshi bKash number.');
  if (!/^[A-Z0-9]{6,20}$/.test(trx)) throw new ApiError(400, 'Enter a valid bKash Transaction ID (6–20 characters).');
  await db.runTransaction(async tx => {
    const orderRef = db.collection('orders').doc(orderId), trxRef = db.collection('usedTransactions').doc(trx);
    const [os, ts] = await Promise.all([tx.get(orderRef), tx.get(trxRef)]);
    if (!os.exists) throw new ApiError(404, 'Order not found.');
    const order = os.data();
    if (order.userId !== user.uid) throw new ApiError(403, 'You cannot submit payment for another user’s order.');
    if (['PAID', 'PENDING_VERIFICATION'].includes(order.status)) throw new ApiError(409, `Order is already in ${order.status} state.`);
    if (Number(paidAmount) !== Number(order.totalAmount)) throw new ApiError(400, `Submitted amount does not match order total (৳${order.totalAmount}).`);
    if (ts.exists) throw new ApiError(409, 'This bKash Transaction ID has already been submitted.');
    tx.create(trxRef, { trxId: trx, orderId, orderNumber: order.orderNumber, userId: user.uid, senderNumber: phone, amount: Number(paidAmount), status: 'PENDING_VERIFICATION', submittedAt: FV.serverTimestamp() });
    tx.update(orderRef, { status: 'PENDING_VERIFICATION', paymentMethod: 'BKASH_MANUAL', paymentDetails: { mode: 'MANUAL', senderNumber: phone, trxId: trx, paidAmount: Number(paidAmount), submittedAt: new Date().toISOString() }, updatedAt: FV.serverTimestamp() });
  });
  const order = (await db.collection('orders').doc(orderId).get()).data();
  await notify(user.uid, 'Payment Submitted', `bKash TrxID ${trx} for Order ${order.orderNumber} is pending admin verification.`, 'PAYMENT');
  await email(order.customerEmail, `Payment Pending Verification: ${order.orderNumber}`, `<p>We received your bKash payment details for order ${order.orderNumber}. Amount: ৳${order.totalAmount}.</p>`).catch(console.error);
  return { success: true, status: 'PENDING_VERIFICATION' };
}
async function verifyPayment(user, data) {
  requireAdmin(user); const { orderId, decision, note = '' } = data;
  if (!orderId || !['APPROVE', 'REJECT'].includes(decision)) throw new ApiError(400, 'Valid orderId and decision are required.');
  const ref = db.collection('orders').doc(orderId), snap = await ref.get();
  if (!snap.exists) throw new ApiError(404, 'Order not found.');
  const order = snap.data(); if (order.status === 'PAID') throw new ApiError(409, 'This order is already marked as PAID.');
  const trx = order.paymentDetails?.trxId;
  const history = { decision, note, verifiedBy: user.email || user.uid, timestamp: new Date().toISOString() };
  if (decision === 'APPROVE') {
    await ref.update({ status: 'PAID', paidAt: FV.serverTimestamp(), updatedAt: FV.serverTimestamp(), verificationHistory: FV.arrayUnion(history) });
    if (trx) await db.collection('usedTransactions').doc(trx).set({ status: 'VERIFIED', verifiedBy: user.uid, verifiedAt: FV.serverTimestamp() }, { merge: true });
    await unlockOrderBooks(orderId, order);
    await notify(order.userId, 'Payment Approved! PDFs Unlocked', `Your payment for Order ${order.orderNumber} is verified. Download your books in My Library.`, 'PAYMENT');
    await email(order.customerEmail, `Payment Approved & PDF Ready: ${order.orderNumber}`, `<p>Your payment for order ${order.orderNumber} has been approved. Log in to My Library to download.</p>`).catch(console.error);
  } else {
    await ref.update({ status: 'REJECTED', rejectionReason: note || 'Transaction could not be verified.', updatedAt: FV.serverTimestamp(), verificationHistory: FV.arrayUnion(history) });
    if (trx) await db.collection('usedTransactions').doc(trx).set({ status: 'REJECTED', verifiedBy: user.uid, verifiedAt: FV.serverTimestamp() }, { merge: true });
    await notify(order.userId, 'Payment Verification Rejected', `Order ${order.orderNumber} was rejected: ${note || 'Invalid TrxID or amount mismatch.'}`, 'PAYMENT');
    await email(order.customerEmail, `Payment Rejected: ${order.orderNumber}`, `<p>Your payment submission for order ${order.orderNumber} could not be verified. Reason: ${note || 'Transaction not verified.'}</p>`).catch(console.error);
  }
  await audit(user, `PAYMENT_${decision}`, orderId, { orderNumber: order.orderNumber, trxId: trx, note });
  return { success: true, status: decision === 'APPROVE' ? 'PAID' : 'REJECTED' };
}
async function downloadPdf(user, data) {
  const bookId = clean(data.bookId); if (!bookId) throw new ApiError(400, 'Book ID is required.');
  const userSnap = await db.collection('users').doc(user.uid).get();
  if (userSnap.data()?.isSuspended) throw new ApiError(403, 'Your account is suspended.');
  const isAdmin = user.admin === true;
  const purchaseRef = db.collection('users').doc(user.uid).collection('purchasedBooks').doc(bookId);
  const purchaseSnap = await purchaseRef.get();
  if (!isAdmin) {
    if (!purchaseSnap.exists || purchaseSnap.data()?.revoked === true) throw new ApiError(403, 'Access denied. Purchase this book and wait for payment approval.');
    const settings = (await db.collection('settings').doc('general').get()).data() || {};
    const max = Number(settings.maxDownloadsPerBook || 10), count = Number(purchaseSnap.data()?.downloadCount || 0);
    if (max > 0 && count >= max) throw new ApiError(429, `You have reached the maximum download limit (${max}).`);
  }
  const bookSnap = await db.collection('books').doc(bookId).get(); if (!bookSnap.exists) throw new ApiError(404, 'Book record not found.');
  const book = bookSnap.data(); const driveId = getDriveId(book);
  if (!driveId) throw new ApiError(400, 'No Google Drive PDF file is configured for this book.');
  const safeName = `${clean(book.title).replace(/[^a-zA-Z0-9\u0980-\u09FF-_ ]/g, '').trim() || 'T7-Library-Book'}.pdf`;
  const batch = db.batch();
  if (!isAdmin && purchaseSnap.exists) batch.update(purchaseRef, { downloadCount: FV.increment(1), lastDownloadedAt: FV.serverTimestamp() });
  batch.set(db.collection('books').doc(bookId), { downloadCount: FV.increment(1) }, { merge: true });
  batch.set(db.collection('downloadLogs').doc(), { userId: user.uid, userEmail: user.email || '', bookId, bookTitle: book.title, downloadedAt: FV.serverTimestamp() });
  await batch.commit();
  return { downloadUrl: `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveId)}`, fileName: safeName, expiresInSeconds: 0, delivery: 'GOOGLE_DRIVE_LINK' };
}
async function bkashConfig() {
  const cfg = { baseUrl: process.env.BKASH_BASE_URL || '', appKey: process.env.BKASH_APP_KEY || '', appSecret: process.env.BKASH_APP_SECRET || '', username: process.env.BKASH_USERNAME || '', password: process.env.BKASH_PASSWORD || '' };
  if (Object.values(cfg).some(v => !v)) throw new ApiError(412, 'Official bKash API credentials are not configured. Use manual bKash Send Money mode.');
  return cfg;
}
async function bkashToken(cfg) {
  const res = await fetch(`${cfg.baseUrl}/tokenized/checkout/token/grant`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', username: cfg.username, password: cfg.password }, body: JSON.stringify({ app_key: cfg.appKey, app_secret: cfg.appSecret }) });
  const data = await res.json(); if (!res.ok || !data.id_token) throw new ApiError(502, data.statusMessage || 'bKash authentication failed.');
  return data.id_token;
}
async function initOfficialPayment(user, data) {
  const orderRef = db.collection('orders').doc(clean(data.orderId)), snap = await orderRef.get();
  if (!snap.exists) throw new ApiError(404, 'Order not found.');
  const order = snap.data(); if (order.userId !== user.uid) throw new ApiError(403, 'Unauthorized order access.');
  if (order.status === 'PAID') throw new ApiError(409, 'Order already paid.');
  const cfg = await bkashConfig(), token = await bkashToken(cfg);
  const res = await fetch(`${cfg.baseUrl}/tokenized/checkout/create`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: token, 'X-APP-Key': cfg.appKey }, body: JSON.stringify({ mode: '0011', payerReference: user.uid, callbackURL: data.callbackURL, amount: Number(order.totalAmount).toFixed(2), currency: 'BDT', intent: 'sale', merchantInvoiceNumber: order.orderNumber }) });
  const result = await res.json(); if (!res.ok || result.statusCode !== '0000' || !result.paymentID) throw new ApiError(502, result.statusMessage || 'bKash payment creation failed.');
  await orderRef.update({ bkashPaymentID: result.paymentID, bkashIdToken: token, updatedAt: FV.serverTimestamp() });
  return { bkashURL: result.bkashURL, paymentID: result.paymentID };
}
async function executeOfficialPayment(user, data) {
  const orderRef = db.collection('orders').doc(clean(data.orderId)), snap = await orderRef.get();
  if (!snap.exists) throw new ApiError(404, 'Order not found.');
  const order = snap.data(); if (order.userId !== user.uid) throw new ApiError(403, 'Unauthorized.');
  if (order.status === 'PAID') return { success: true, alreadyPaid: true };
  if (!data.paymentID || order.bkashPaymentID !== data.paymentID || !order.bkashIdToken) throw new ApiError(400, 'Payment ID mismatch.');
  const cfg = await bkashConfig();
  const res = await fetch(`${cfg.baseUrl}/tokenized/checkout/execute`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: order.bkashIdToken, 'X-APP-Key': cfg.appKey }, body: JSON.stringify({ paymentID: data.paymentID }) });
  const result = await res.json();
  if (!res.ok || result.statusCode !== '0000' || result.transactionStatus !== 'Completed') throw new ApiError(409, result.statusMessage || 'bKash payment was not completed.');
  const amount = Number(result.amount), trx = clean(result.trxID);
  if (Math.abs(amount - Number(order.totalAmount)) > 0.5) throw new ApiError(409, 'Paid amount mismatch with order total.');
  const trxRef = db.collection('usedTransactions').doc(trx);
  await db.runTransaction(async tx => {
    const used = await tx.get(trxRef); if (used.exists) throw new ApiError(409, 'Duplicate bKash transaction detected.');
    tx.create(trxRef, { trxId: trx, orderId: data.orderId, orderNumber: order.orderNumber, userId: user.uid, senderNumber: result.customerMsisdn || '', amount, status: 'VERIFIED', verifiedAt: FV.serverTimestamp() });
    tx.update(orderRef, { status: 'PAID', paymentMethod: 'BKASH_API', paidAt: FV.serverTimestamp(), bkashIdToken: FV.delete(), paymentDetails: { mode: 'API', senderNumber: result.customerMsisdn || '', trxId: trx, paidAmount: amount, submittedAt: new Date().toISOString() }, updatedAt: FV.serverTimestamp() });
  });
  await unlockOrderBooks(data.orderId, order);
  await notify(user.uid, 'bKash Payment Confirmed!', `Order ${order.orderNumber} paid via bKash (TrxID: ${trx}). Ready to download!`, 'PAYMENT');
  await email(order.customerEmail, `Payment Approved: ${order.orderNumber}`, `<p>Your bKash payment has been confirmed. Your books are available in My Library.</p>`).catch(console.error);
  return { success: true, trxID: trx };
}

async function createCloudinaryUploadSignature(user) {
  requireAdmin(user);
  const cloudName = clean(process.env.CLOUDINARY_CLOUD_NAME);
  const apiKey = clean(process.env.CLOUDINARY_API_KEY);
  const apiSecret = clean(process.env.CLOUDINARY_API_SECRET);
  if (!cloudName || !apiKey || !apiSecret) {
    throw new ApiError(412, 'Cloudinary is not configured. Add its credentials to Netlify environment variables.');
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 't7-library/books';
  const signatureBase = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash('sha1').update(signatureBase).digest('hex');
  return { cloudName, apiKey, timestamp, folder, signature };
}

async function adminAction(user, action, data) {
  if (action === 'setAdminRole') {
    if (!user.uid) throw new ApiError(401, 'Sign in required.');
    const admins = await db.collection('users').where('role', '==', 'admin').limit(1).get();
    if (!admins.empty) {
      requireAdmin(user);
    } else {
      const initialEmail = clean(process.env.INITIAL_ADMIN_EMAIL).toLowerCase();
      const callerEmail = clean(user.email).toLowerCase();
      const requestedEmail = clean(data.targetEmail).toLowerCase();
      // Before the first admin exists, the configured account may only grant
      // admin to itself. This prevents bootstrapping a different email.
      if (!initialEmail || callerEmail !== initialEmail || requestedEmail !== callerEmail || data.isAdmin !== true) {
        throw new ApiError(403, 'Only the configured initial admin account can activate itself as the first admin.');
      }
    }
    const target = await auth.getUserByEmail(clean(data.targetEmail));
    await auth.setCustomUserClaims(target.uid, { ...(target.customClaims || {}), admin: Boolean(data.isAdmin) });
    await db.collection('users').doc(target.uid).set({ email: target.email, displayName: target.displayName || 'Admin', role: data.isAdmin ? 'admin' : 'customer', updatedAt: FV.serverTimestamp() }, { merge: true });
    await audit(user, data.isAdmin ? 'GRANT_ADMIN' : 'REVOKE_ADMIN', target.uid, { targetEmail: target.email });
    return { success: true, uid: target.uid, admin: Boolean(data.isAdmin) };
  }
  requireAdmin(user);
  if (action === 'toggleUserSuspension') {
    if (!data.targetUid) throw new ApiError(400, 'Target UID required.');
    if (data.targetUid === user.uid) throw new ApiError(409, 'You cannot suspend your own admin account.');
    await auth.updateUser(data.targetUid, { disabled: Boolean(data.suspend) });
    await db.collection('users').doc(data.targetUid).set({ isSuspended: Boolean(data.suspend), updatedAt: FV.serverTimestamp() }, { merge: true });
    await audit(user, data.suspend ? 'SUSPEND_USER' : 'RESTORE_USER', data.targetUid);
    return { success: true };
  }
  if (action === 'toggleBookAccess') {
    const ref = db.collection('users').doc(data.userId).collection('purchasedBooks').doc(data.bookId);
    const snap = await ref.get(); if (!snap.exists) throw new ApiError(404, 'Purchase record not found.');
    await ref.update({ revoked: Boolean(data.revoke), updatedAt: FV.serverTimestamp() });
    await audit(user, data.revoke ? 'REVOKE_BOOK_ACCESS' : 'RESTORE_BOOK_ACCESS', `${data.userId}_${data.bookId}`, { userId: data.userId, bookId: data.bookId });
    return { success: true };
  }
  if (action === 'updateOrderStatusAdmin') {
    if (!data.orderId || !['CANCELLED', 'REFUNDED'].includes(data.status)) throw new ApiError(400, 'Valid orderId and status required.');
    const ref = db.collection('orders').doc(data.orderId), snap = await ref.get(); if (!snap.exists) throw new ApiError(404, 'Order not found.');
    const order = snap.data(), batch = db.batch();
    batch.update(ref, { status: data.status, statusReason: data.reason || '', updatedAt: FV.serverTimestamp(), verificationHistory: FV.arrayUnion({ decision: data.status, note: data.reason || '', verifiedBy: user.email || user.uid, timestamp: new Date().toISOString() }) });
    if (order.status === 'PAID') for (const item of order.items || []) batch.set(db.collection('users').doc(order.userId).collection('purchasedBooks').doc(item.bookId), { revoked: true }, { merge: true });
    await batch.commit(); await notify(order.userId, `Order ${data.status}`, `Order ${order.orderNumber} has been marked as ${data.status}. ${data.reason || ''}`, 'ORDER');
    await audit(user, `ORDER_${data.status}`, data.orderId, { orderNumber: order.orderNumber, reason: data.reason || '' });
    return { success: true };
  }
  throw new ApiError(404, 'Unknown admin action.');
}

export default async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { Allow: 'POST, OPTIONS' } });
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed.' });
  try {
    const user = await userFromRequest(request);
    const data = await request.json().catch(() => null);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new ApiError(400, 'Invalid request body.');
    const action = clean(data.action);
    let result;
    switch (action) {
      case 'getCloudinaryUploadSignature': result = await createCloudinaryUploadSignature(user); break;
      case 'createOrder': result = await createOrder(user, data); break;
      case 'submitManualBkashPayment': result = await submitManualPayment(user, data); break;
      case 'verifyManualPayment': result = await verifyPayment(user, data); break;
      case 'getSecurePdfDownloadUrl': result = await downloadPdf(user, data); break;
      case 'setAdminRole': case 'toggleUserSuspension': case 'toggleBookAccess': case 'updateOrderStatusAdmin': result = await adminAction(user, action, data); break;
      case 'initOfficialBkashPayment': result = await initOfficialPayment(user, data); break;
      case 'executeOfficialBkashPayment': result = await executeOfficialPayment(user, data); break;
      default: throw new ApiError(404, 'Unknown API action.');
    }
    return json(200, { data: result });
  } catch (error) {
    if (error instanceof ApiError) return json(error.status, { error: error.message });
    console.error('T7 API unexpected error:', error?.code || error?.name || 'Unknown error');
    return json(500, { error: 'Internal server error. Please try again.' });
  }
};
