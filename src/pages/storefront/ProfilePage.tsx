import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Package, History, LogOut, ExternalLink } from 'lucide-react';
import { collection, query, where, orderBy, getDocs, limit } from 'firebase/firestore';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { fetchUserOrders } from '../../services/orderService';
import { db } from '../../config/firebase';
import { Order } from '../../types';
import { formatDateTime, formatPrice } from '../../utils/formatters';

export const ProfilePage: React.FC = () => {
  const { currentUser, userProfile, logout } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [downloadLogs, setDownloadLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    Promise.all([
      fetchUserOrders(currentUser.uid),
      getDocs(
        query(
          collection(db, 'downloadLogs'),
          where('userId', '==', currentUser.uid),
          orderBy('downloadedAt', 'desc'),
          limit(20)
        )
      )
    ])
      .then(([userOrds, dlSnap]) => {
        setOrders(userOrds);
        setDownloadLogs(dlSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      })
      .finally(() => setLoading(false));
  }, [currentUser]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Profile Header Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            style={{ backgroundColor: settings.primaryColor }}
            className="w-14 h-14 rounded-2xl text-white flex items-center justify-center font-extrabold text-xl"
          >
            <User className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold">
              {userProfile?.displayName || currentUser?.displayName || 'Reader'}
            </h1>
            <p className="text-sm text-slate-500">{currentUser?.email}</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/50 text-rose-600 text-xs font-bold inline-flex items-center gap-2 hover:bg-rose-50 dark:hover:bg-rose-950/30 self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>

      {/* Order History */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-extrabold flex items-center gap-2">
          <Package className="w-5 h-5 text-brand-primary" /> Order History
        </h2>

        {loading ? (
          <p className="text-sm text-slate-500">Loading orders...</p>
        ) : orders.length === 0 ? (
          <p className="text-sm text-slate-500">You have not placed any orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-400">
                  <th className="py-3 pr-4">Order ID</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Books</th>
                  <th className="py-3 pr-4">Total</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {orders.map((ord) => (
                  <tr key={ord.orderId}>
                    <td className="py-3.5 pr-4 font-mono font-bold">{ord.orderNumber}</td>
                    <td className="py-3.5 pr-4 text-xs text-slate-500">
                      {formatDateTime(ord.createdAt)}
                    </td>
                    <td className="py-3.5 pr-4">{ord.items.length} book(s)</td>
                    <td className="py-3.5 pr-4 font-bold">
                      {formatPrice(ord.totalAmount, settings.currencySymbol)}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          ord.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : ord.status === 'PENDING_VERIFICATION'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                            : ord.status === 'REJECTED'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      {ord.status === 'AWAITING_PAYMENT' ? (
                        <Link
                          to={`/checkout?orderId=${ord.orderId}`}
                          className="text-xs font-bold text-[#E2136E] hover:underline"
                        >
                          Pay Now
                        </Link>
                      ) : (
                        <Link
                          to={`/order-confirmation/${ord.orderId}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:underline"
                        >
                          Details <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Download History */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-extrabold flex items-center gap-2">
          <History className="w-5 h-5 text-brand-primary" /> Recent PDF Downloads
        </h2>
        {downloadLogs.length === 0 ? (
          <p className="text-sm text-slate-500">No download logs yet.</p>
        ) : (
          <div className="space-y-2">
            {downloadLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between text-xs p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50"
              >
                <span className="font-semibold">{log.bookTitle}</span>
                <span className="text-slate-400">{formatDateTime(log.downloadedAt)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};