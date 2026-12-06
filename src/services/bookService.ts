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
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Book, Category, Review } from '../types';

export async function fetchPublishedBooks(): Promise<Book[]> {
  const q = query(
    collection(db, 'books'),
    where('isPublished', '==', true),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Book, 'id'>) }));
}

export async function fetchAllBooksAdmin(): Promise<Book[]> {
  const q = query(collection(db, 'books'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Book, 'id'>) }));
}

export async function fetchBookById(bookId: string): Promise<Book | null> {
  const snap = await getDoc(doc(db, 'books', bookId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Book, 'id'>) };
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
  await updateDoc(doc(db, 'books', bookId), {
    ...data,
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
    where('bookId', '==', bookId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
}

export async function fetchRecentReviews(): Promise<Review[]> {
  const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'));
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