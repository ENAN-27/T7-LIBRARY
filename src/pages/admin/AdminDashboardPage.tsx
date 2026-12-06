import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Banknote,
  ShoppingBag,
  BookOpen,
  Users,
  Clock,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { Book, Order } from '../../types';
import { fetchAllBooksAdmin } from '../../services/bookService';
import { fetchAllOrdersAdmin } from '../../services/orderService';
import { useSettings } from '../../contexts/SettingsContext';
import { formatDateTime, formatPrice } from '../../utils/formatters';

export const AdminDashboardPage: React.FC = () => {
  const { settings } = useSettings();
  const [books, setBooks] = useState<Book[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchAllBooksAdmin(),
      fetchAllOrdersAdmin(),
      getDocs(collection(db, 'users'))
    ])
      .then(([b, o, uSnap]) => {
        setBooks(b);
        setOrders(o);
        setCustomerCount(uSnap.size);
      })
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const paidOrders = orders.filter((o) => o.status === 'PAID');
    const pendingOrders = orders.filter((o) => o.status === 'PENDING_VERIFICATION');
    const totalRevenue = paidOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

    return {
      totalRevenue,
      totalOrders: orders.length,
      totalBooks: books.length,
      customerCount,
      pendingCount: pendingOrders.length,
      completedCount: paidOrders.length
    };
  }, [books, orders, customerCount]);

  // Last 7 days daily sales chart data
  const last7DaysSales = useMemo(() => {
    const days: { label: string; dateKey: string; total: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push({
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dateKey: key,
        total: 0
      });
    }

    orders
      .filter((o) => o.status === 'PAID' && o.createdAt)
      .forEach((o) => {
        const dt = o.createdAt.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
        const key = dt.toISOString().slice(0, 10);
        const match = days.find((d) => d.dateKey === key);
        if (match) match.total += Number(o.totalAmount) || 0;
      });

    return days;
  }, [orders]);

  const maxDailySale = Math.max(100, ...last7DaysSales.map((d) => d.total));
  const topBooks = [...books].sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0)).slice(0, 5);

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-500">Loading analytics...</div>;
  }

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatPrice(stats.totalRevenue, settings.currencySymbol),
      icon: Banknote,
      color: 'text-emerald-600 bg-emerald-500/10'
    },
    {
      label: 'Pending bKash Verification',
      value: stats.pendingCount,
      icon: Clock,
      color: 'text-amber-600 bg-amber-500/10'
    },
    {
      label: 'Completed Orders',
      value: stats.completedCount,
      icon: CheckCircle2,
      color: 'text-teal-600 bg-teal-500/10'
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders,
      icon: ShoppingBag,
      color: 'text-indigo-600 bg-indigo-500/10'
    },
    {
      label: 'Total Books',
      value: stats.totalBooks,
      icon: BookOpen,
      color: 'text-sky-600 bg-sky-500/10'
    },
    {
      label: 'Total Customers',
      value: stats.customerCount,
      icon: Users,
      color: 'text-rose-600 bg-rose-500/10'
    }
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Dashboard Overview</h1>
          <p className="text-xs text-slate-500">Real-time store revenue, bKash verifications & book sales</p>
        </div>
        {stats.pendingCount > 0 && (
          <Link
            to="/admin/payments"
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-2 shadow"
          >
            Verify {stats.pendingCount} Pending bKash Payment(s) <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-semibold text-slate-500">{kpi.label}</div>
                <div className="text-2xl font-extrabold mt-1">{kpi.value}</div>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${kpi.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* 7-Day Sales Chart + Bestsellers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h3 className="font-bold text-base mb-6">Last 7 Days Verified Revenue</h3>
          <div className="h-48 flex items-end justify-between gap-3 pt-4">
            {last7DaysSales.map((day) => {
              const heightPct = Math.max(6, Math.round((day.total / maxDailySale) * 100));
              return (
                <div key={day.dateKey} className="flex-1 flex flex-col items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-500">
                    {day.total > 0 ? `৳${day.total}` : ''}
                  </span>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-t-lg h-36 flex items-end">
                    <div
                      style={{ height: `${heightPct}%`, backgroundColor: settings.primaryColor }}
                      className="w-full rounded-t-lg transition-all duration-500"
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-500">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="font-bold text-base">Bestselling Books</h3>
          {topBooks.length === 0 ? (
            <p className="text-xs text-slate-500">No books uploaded yet.</p>
          ) : (
            <div className="space-y-3">
              {topBooks.map((b, i) => (
                <div key={b.id} className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center justify-center shrink-0">
                      #{i + 1}
                    </span>
                    <span className="font-semibold truncate">{b.title}</span>
                  </div>
                  <span className="text-xs font-bold text-teal-600 shrink-0">
                    {b.salesCount || 0} sold
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-base">Recent Orders & Transactions</h3>
          <Link to="/admin/orders" className="text-xs font-bold text-teal-600 hover:underline">
            View All Orders
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase">
                <th className="py-2.5 pr-4">Order</th>
                <th className="py-2.5 pr-4">Customer</th>
                <th className="py-2.5 pr-4">bKash TrxID</th>
                <th className="py-2.5 pr-4">Amount</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {orders.slice(0, 8).map((o) => (
                <tr key={o.orderId}>
                  <td className="py-3 pr-4 font-mono font-bold">{o.orderNumber}</td>
                  <td className="py-3 pr-4">{o.customerName}</td>
                  <td className="py-3 pr-4 font-mono">{o.paymentDetails?.trxId || '—'}</td>
                  <td className="py-3 pr-4 font-bold">
                    {formatPrice(o.totalAmount, settings.currencySymbol)}
                  </td>
                  <td className="py-3 pr-4">
                    <span className="px-2 py-0.5 rounded-full font-bold bg-slate-100 dark:bg-slate-800">
                      {o.status}
                    </span>
                  </td>
                  <td className="py-3 text-right text-slate-400">{formatDateTime(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};