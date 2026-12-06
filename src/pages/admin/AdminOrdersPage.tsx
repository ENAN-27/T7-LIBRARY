import React, { useEffect, useState } from 'react';
import { Check, X, Ban, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { Order } from '../../types';
import {
  fetchAllOrdersAdmin,
  adminVerifyPayment,
  adminUpdateOrderStatus
} from '../../services/orderService';
import { formatDateTime, formatPrice } from '../../utils/formatters';

export const AdminOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadOrders = async () => {
    setLoading(true);
    const list = await fetchAllOrdersAdmin();
    setOrders(list);
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        (o.paymentDetails?.trxId || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleDecision = async (orderId: string, decision: 'APPROVE' | 'REJECT') => {
    let note = '';
    if (decision === 'REJECT') {
      const input = window.prompt('Enter rejection reason for customer:');
      if (input === null) return;
      note = input;
    }
    setProcessingId(orderId);
    try {
      await adminVerifyPayment(orderId, decision, note);
      toast.success(
        decision === 'APPROVE'
          ? 'Payment approved & PDFs unlocked for customer!'
          : 'Payment rejected.'
      );
      await loadOrders();
    } catch (err: any) {
      toast.error(err.message || 'Action failed.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancelOrRefund = async (orderId: string, status: 'CANCELLED' | 'REFUNDED') => {
    const reason = window.prompt(`Enter reason to mark order as ${status}:`);
    if (reason === null) return;
    setProcessingId(orderId);
    try {
      await adminUpdateOrderStatus(orderId, status, reason);
      toast.success(`Order marked as ${status} and book access revoked.`);
      await loadOrders();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update order.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Order Management</h1>
          <p className="text-xs text-slate-500">Verify bKash payments, inspect order history & manage refunds</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Order, Email, TrxID..."
              className="pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs outline-none"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
            <option value="PAID">Paid</option>
            <option value="AWAITING_PAYMENT">Awaiting Payment</option>
            <option value="REJECTED">Rejected</option>
            <option value="REFUNDED">Refunded</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-500 uppercase">
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Books</th>
                <th className="py-3 px-4">bKash Info</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Loading orders...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No matching orders.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.orderId}>
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold">{o.orderNumber}</div>
                      <div className="text-[11px] text-slate-400">{formatDateTime(o.createdAt)}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold">{o.customerName}</div>
                      <div className="text-slate-400">{o.customerEmail}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      {o.items.map((i) => i.title).join(', ')}
                    </td>
                    <td className="py-3.5 px-4">
                      {o.paymentDetails ? (
                        <div>
                          <div className="font-mono font-bold text-pink-600">
                            {o.paymentDetails.trxId}
                          </div>
                          <div className="text-slate-400">From: {o.paymentDetails.senderNumber}</div>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold">{formatPrice(o.totalAmount)}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full font-bold ${
                          o.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-700'
                            : o.status === 'PENDING_VERIFICATION'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1.5">
                      {o.status === 'PENDING_VERIFICATION' && (
                        <>
                          <button
                            disabled={processingId === o.orderId}
                            onClick={() => handleDecision(o.orderId, 'APPROVE')}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            disabled={processingId === o.orderId}
                            onClick={() => handleDecision(o.orderId, 'REJECT')}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold inline-flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                        </>
                      )}
                      {o.status === 'PAID' && (
                        <button
                          disabled={processingId === o.orderId}
                          onClick={() => handleCancelOrRefund(o.orderId, 'REFUNDED')}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold inline-flex items-center gap-1"
                        >
                          <Ban className="w-3.5 h-3.5" /> Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};