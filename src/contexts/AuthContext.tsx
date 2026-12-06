import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  sendPasswordResetEmail
} from 'firebase/auth';
import {
  doc,
  setDoc,
  onSnapshot,
  collection,
  query,
  orderBy,
  limit,
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../config/firebase';
import { PurchasedBook, UserNotification, UserProfile } from '../types';

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  purchasedBooks: PurchasedBook[];
  purchasedBookIds: Set<string>;
  notifications: UserNotification[];
  unreadNotifCount: number;
  loading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshAdminClaim: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [purchasedBooks, setPurchasedBooks] = useState<PurchasedBook[]>([]);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const ensureUserDoc = async (user: User, extra?: { displayName?: string; phone?: string }) => {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        email: user.email || '',
        displayName: extra?.displayName || user.displayName || 'Reader',
        phone: extra?.phone || '',
        createdAt: serverTimestamp()
      });
    }
  };

  const refreshAdminClaim = async (): Promise<boolean> => {
    if (!auth.currentUser) {
      setIsAdmin(false);
      return false;
    }
    const tokenResult = await auth.currentUser.getIdTokenResult(true);
    const adminFlag = tokenResult.claims.admin === true;
    setIsAdmin(adminFlag);
    return adminFlag;
  };

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);

      if (!user) {
        setUserProfile(null);
        setIsAdmin(false);
        setPurchasedBooks([]);
        setNotifications([]);
        setLoading(false);
        return;
      }

      try {
        await ensureUserDoc(user);
        const tokenResult = await user.getIdTokenResult();
        setIsAdmin(tokenResult.claims.admin === true);
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubAuth();
  }, []);

  // Listen to user profile, purchased books, and notifications
  useEffect(() => {
    if (!currentUser) return;

    const unsubProfile = onSnapshot(doc(db, 'users', currentUser.uid), (snap) => {
      if (snap.exists()) {
        setUserProfile(snap.data() as UserProfile);
      }
    });

    const unsubPurchases = onSnapshot(
      collection(db, 'users', currentUser.uid, 'purchasedBooks'),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as PurchasedBook)
          .filter((item) => !item.revoked);
        setPurchasedBooks(list);
      }
    );

    const notifQuery = query(
      collection(db, 'users', currentUser.uid, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const unsubNotifs = onSnapshot(notifQuery, (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<UserNotification, 'id'>)
      }));
      setNotifications(list);
    });

    return () => {
      unsubProfile();
      unsubPurchases();
      unsubNotifs();
    };
  }, [currentUser]);

  const loginWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const tokenResult = await cred.user.getIdTokenResult(true);
    setIsAdmin(tokenResult.claims.admin === true);
  };

  const registerWithEmail = async (name: string, email: string, password: string, phone?: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    await ensureUserDoc(cred.user, { displayName: name, phone });
  };

  const loginWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await ensureUserDoc(cred.user);
    const tokenResult = await cred.user.getIdTokenResult(true);
    setIsAdmin(tokenResult.claims.admin === true);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const purchasedBookIds = new Set(purchasedBooks.map((b) => b.bookId));
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        userProfile,
        isAdmin,
        purchasedBooks,
        purchasedBookIds,
        notifications,
        unreadNotifCount,
        loading,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        resetPassword,
        refreshAdminClaim
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);