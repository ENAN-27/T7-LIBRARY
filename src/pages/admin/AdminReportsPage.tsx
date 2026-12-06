import React, { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { fetchAllOrdersAdmin } from '../../services/orderService';
import { fetchAllBooksAdmin } from '../../services/bookService';
import { Book, Order } from '../../types';
import { formatDateTime, formatPrice } from '../../utils/formatters';
import { exportToCsv } from '../../utils/csvExport';

export const AdminReportsPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [period, setPeriod] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | 'ALL'>('MONTHLY');

  useEffect(() => {
    Promise.all([fetchAllOrdersAdmin(), fetchAllBooksAdmin()]).then(([o, b]) => {
      setOrders(o.filter((item) => item.status === 'PAID'));
      setBooks(b);
    });
  }, []);

  const filteredPaidOrders = useMemo(() => {
    const now = Date.now();
    const msMap = {
      DAILY: 24 * 60 * 60 * 1000,
      WEEKLY: 7 * 24 * 60 * 60 * 1000,
      MONTHLY: 30 * 24 * 60 * 60 * 1000,
      YEARLY: 365 * 24 * 60 * 60 * 1000,
      ALL: Infinity
    };
    const cutoff = now - msMap[period];
    return orders.filter((o) => {
      if (period === 'ALL' || !o.createdAt) return true;
      const t = o.createdAt.toDate ? o.createdAt.toDate().getTime() : new Date(o.createdAt).getTime();
      return t >= cutoff;
    });
  }, [orders, period]);

  const totalPeriodRevenue = filteredPaidOrders.reduce(
    (sum, o) => sum + (Number(o.totalAmount) || 0),
    0
  );

  const handleExportOrdersCsv = () => {
    const rows = filteredPaidOrders.map((o) => ({
      OrderNumber: o.orderNumber,
      CustomerName: o.customerName,
      CustomerEmail: o.customerEmail,
      PaymentMethod: o.paymentMethod,
      TrxID: o.paymentDetails?.trxId || '',
      SenderNumber: o.paymentDetails?.senderNumber || '',
      AmountBDT: o.totalAmount,
      Status: o.status,
      Date: formatDateTime(o.createdAt)
    }));
    exportToCsv(`t7-library-sales-${period.toLowerCase()}`, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Financial & Book Sales Reports</h1>
          <p className="text-xs text-slate-500">Export verified bKash sales & book revenue to CSV</p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as any)}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold"
          >
            <option value="DAILY">Last 24 Hours (Daily)</option>
            <option value="WEEKLY">Last 7 Days (Weekly)</option>
            <option value="MONTHLY">Last 30 Days (Monthly)</option>
            <option value="YEARLY">Last 365 Days (Yearly)</option>
            <option value="ALL">All Time</option>
          </select>

          <button
            onClick={handleExportOrdersCsv}
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Period Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="text-xs font-semibold text-slate-500 uppercase">Verified Revenue ({period})</div>
          <div className="text-3xl font-extrabold text-emerald-600 mt-1">
            {formatPrice(totalPeriodRevenue)}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="text-xs font-semibold text-slate-500 uppercase">Paid Orders ({period})</div>
          <div className="text-3xl font-extrabold mt-1">{filteredPaidOrders.length}</div>
        </div>
      </div>

      {/* Book-wise Revenue Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="font-bold text-base">Book-Wise Sales & Downloads</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase">
                <th className="py-2.5 pr-4">Book Title</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Units Sold</th>
                <th className="py-2.5 pr-4">Total Downloads</th>
                <th className="py-2.5 text-right">Est. Gross Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {books.map((b) => {
                const unitPrice = b.discountPrice || b.price || 0;
                return (
                  <tr key={b.id}>
                    <td className="py-3 pr-4 font-bold">{b.title}</td>
                    <td className="py-3 pr-4">{b.categoryName}</td>
                    <td className="py-3 pr-4">{b.salesCount || 0}</td>
                    <td className="py-3 pr-4">{b.downloadCount || 0}</td>
                    <td className="py-3 text-right font-bold">
                      {formatPrice((b.salesCount || 0) * unitPrice)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};