import React, { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { Search, UserX, UserCheck, BookLock } from 'lucide-react';
import toast from 'react-hot-toast';
import { db } from '../../config/firebase';
import { PurchasedBook, UserProfile } from '../../types';
import {
  suspendOrRestoreCustomer,
  revokeOrRestoreCustomerBook
} from '../../services/settingsService';
import { formatPrice } from '../../utils/formatters';

export const AdminCustomersPage: React.FC = () => {
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [userBooks, setUserBooks] = useState<PurchasedBook[]>([]);

  const loadCustomers = async () => {
    const snap = await getDocs(collection(db, 'users'));
    setCustomers(snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<UserProfile, 'uid'>) })));
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleToggleSuspend = async (user: UserProfile) => {
    const nextState = !user.isSuspended;
    if (!window.confirm(`${nextState ? 'Suspend' : 'Restore'} ${user.email}?`)) return;
    try {
      await suspendOrRestoreCustomer(user.uid, nextState);
      toast.success(nextState ? 'Customer suspended' : 'Customer restored');
      loadCustomers();
    } catch (err: any) {
      toast.error(err.message || 'Operation failed');
    }
  };

  const openLibraryInspector = async (user: UserProfile) => {
    setSelectedUser(user);
    const snap = await getDocs(collection(db, 'users', user.uid, 'purchasedBooks'));
    setUserBooks(snap.docs.map((d) => d.data() as PurchasedBook));
  };

  const handleToggleBookRevoke = async (book: PurchasedBook) => {
    if (!selectedUser) return;
    const nextRevoke = !book.revoked;
    await revokeOrRestoreCustomerBook(selectedUser.uid, book.bookId, nextRevoke);
    toast.success(nextRevoke ? 'PDF access revoked' : 'PDF access restored');
    openLibraryInspector(selectedUser);
  };

  const filtered = customers.filter(
    (c) =>
      (c.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.displayName || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Customer Management</h1>
          <p className="text-xs text-slate-500">Manage reader accounts, suspension status & PDF library access</p>
        </div>

        <div className="relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs outline-none"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-500 uppercase">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Orders</th>
                <th className="py-3 px-4">Total Spent</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((c) => (
                <tr key={c.uid}>
                  <td className="py-3.5 px-4">
                    <div className="font-bold">{c.displayName || 'Reader'}</div>
                    <div className="text-slate-400">{c.email}</div>
                  </td>
                  <td className="py-3.5 px-4">{c.orderCount || 0}</td>
                  <td className="py-3.5 px-4 font-bold">{formatPrice(c.totalSpent || 0)}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        c.isSuspended
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {c.isSuspended ? 'Suspended' : 'Active'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-2">
                    <button
                      onClick={() => openLibraryInspector(c)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold inline-flex items-center gap-1"
                    >
                      <BookLock className="w-3.5 h-3.5" /> Library Access
                    </button>
                    <button
                      onClick={() => handleToggleSuspend(c)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold inline-flex items-center gap-1"
                    >
                      {c.isSuspended ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600" /> Restore
                        </>
                      ) : (
                        <>
                          <UserX className="w-3.5 h-3.5 text-rose-600" /> Suspend
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Library Access Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-base">
                Purchased Books — {selectedUser.displayName}
              </h3>
              <button onClick={() => setSelectedUser(null)} className="text-xs text-slate-400">
                Close
              </button>
            </div>
            {userBooks.length === 0 ? (
              <p className="text-xs text-slate-500">This customer has no unlocked books.</p>
            ) : (
              <div className="space-y-2">
                {userBooks.map((b) => (
                  <div
                    key={b.bookId}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold">{b.title}</div>
                      <div className="text-slate-400">Downloads: {b.downloadCount || 0}</div>
                    </div>
                    <button
                      onClick={() => handleToggleBookRevoke(b)}
                      className={`px-3 py-1.5 rounded-lg font-bold text-white ${
                        b.revoked ? 'bg-emerald-600' : 'bg-rose-600'
                      }`}
                    >
                      {b.revoked ? 'Restore Access' : 'Revoke PDF'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};