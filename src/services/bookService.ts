import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  limit,
  type DocumentData,
  type QueryDocumentSnapshot
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Book, Category, Review } from '../types';

const bookCollection = () => collection(db, 'books');

function mapBook(snapshot: QueryDocumentSnapshot<DocumentData>): Book {
  const data = snapshot.data() as Book;
  return {
    ...data,
    id: snapshot.id,
    coverUrl: typeof data.coverUrl === 'string' ? data.coverUrl.trim() : '',
    previewImages: Array.isArray(data.previewImages) ? data.previewImages.filter(
      (image): image is string => typeof image === 'string' && !!image.trim()
    ) : [],
    ratingAverage: Number(data.ratingAverage) || 5
  };
}

function timestampMillis(value: unknown): number {
  if (value instanceof Date) return value.getTime() || 0;
  if (typeof value === 'string') return Date.parse(value) || 0;
  if (value && typeof value === 'object' && 'toMillis' in value && typeof value.toMillis === 'function') return value.toMillis();
  return 0;
}

function newestFirst(left: { createdAt?: unknown; id: string }, right: { createdAt?: unknown; id: string }) {
  return timestampMillis(right.createdAt) - timestampMillis(left.createdAt) || left.id.localeCompare(right.id);
}

export async function fetchPublishedBooks(): Promise<Book[]> {
  const q = query(bookCollection(), where('isPublished', '==', true));
  const snap = await getDocs(q);
  return snap.docs.map(mapBook).sort(newestFirst);
}

export async function fetchAllBooksAdmin(): Promise<Book[]> {
  const snap = await getDocs(bookCollection());
  return snap.docs.map(mapBook).sort(newestFirst);
}

export async function fetchBookById(bookId: string, allowDraft = false): Promise<Book | null> {
  if (!bookId || bookId.includes('/')) return null;
  try {
    const snap = await getDoc(doc(bookCollection(), bookId));
    if (snap.exists() && (allowDraft || snap.data().isPublished === true)) return mapBook(snap);
  } catch (error) {
    if (!(error instanceof Error) || !('code' in error) || error.code !== 'permission-denied') throw error;
  }

  const published = where('isPublished', '==', true);
  const aliases = await Promise.all(['slug', 'id'].map((field) => getDocs(
    query(bookCollection(), published, where(field, '==', bookId), limit(2))
  )));
  const matches = new Map(aliases.flatMap((snapshot) => snapshot.docs).map((snapshot) => [snapshot.id, snapshot]));
  return matches.size === 1 ? mapBook([...matches.values()][0]) : null;
}

export async function createBook(bookData: Omit<Book, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, 'books'), {
    ...bookData,
    salesCount: 0,
    downloadCount: 0,
    ratingAverage: 5,
    ratingCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return ref.id;
}

export async function updateBook(bookId: string, data: Partial<Book>): Promise<void> {
  const { id: _id, ...changes } = data;
  await updateDoc(doc(db, 'books', bookId), {
    ...changes,
    updatedAt: serverTimestamp()
  });
}

export async function deleteBook(bookId: string): Promise<void> {
  await deleteDoc(doc(db, 'books', bookId));
}

// Categories
export async function fetchCategories(): Promise<Category[]> {
  const q = query(collection(db, 'categories'), orderBy('order', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }));
}

export async function saveCategory(cat: Partial<Category> & { id?: string }): Promise<void> {
  if (cat.id) {
    const { id, ...rest } = cat;
    await updateDoc(doc(db, 'categories', id), rest);
  } else {
    await addDoc(collection(db, 'categories'), {
      name: cat.name || 'Untitled',
      slug: cat.slug || 'untitled',
      description: cat.description || '',
      order: cat.order ?? 0,
      isActive: cat.isActive ?? true
    });
  }
}

export async function deleteCategory(id: string): Promise<void> {
  await deleteDoc(doc(db, 'categories', id));
}

// Reviews
export async function fetchBookReviews(bookId: string): Promise<Review[]> {
  const q = query(
    collection(db, 'reviews'),
    where('bookId', '==', bookId)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as Omit<Review, 'id'>), id: d.id })).sort(newestFirst);
}

export async function fetchRecentReviews(): Promise<Review[]> {
  const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(6));
  const snap = await getDocs(q);
  return snap.docs.slice(0, 6).map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
}

export async function addBookReview(review: Omit<Review, 'id' | 'createdAt'>): Promise<void> {
  await addDoc(collection(db, 'reviews'), {
    ...review,
    createdAt: serverTimestamp()
  });
}

// Newsletter
export async function subscribeNewsletter(email: string): Promise<void> {
  await addDoc(collection(db, 'subscribers'), {
    email: email.trim().toLowerCase(),
    subscribedAt: serverTimestamp()
  });
}
