import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { CheckCircle2, Clock, XCircle, Download, Library, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { db } from '../../config/firebase';
import { Order } from '../../types';
import { useSettings } from '../../contexts/SettingsContext';
import { formatPrice } from '../../utils/formatters';
import { requestSecurePdfDownload } from '../../services/orderService';

export const OrderConfirmationPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const { settings } = useSettings();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;
    const unsub = onSnapshot(doc(db, 'orders', orderId), (snap) => {
      if (snap.exists()) {
        setOrder(snap.data() as Order);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [orderId]);

  const handleDownload = async (bookId: string) => {
    setDownloadingId(bookId);
    try {
      const res = await requestSecurePdfDownload(bookId);
      window.open(res.downloadUrl, '_blank', 'noopener,noreferrer');
      toast.success('Opening your PDF download!');
    } catch (err: any) {
      toast.error(err.message || 'Could not generate secure PDF link.');
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <div className="w-8 h-8 border-4 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center">
        <h2 className="text-xl font-bold">Order not found</h2>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-sm space-y-6">
        {/* Status Header */}
        {order.status === 'PAID' ? (
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-emerald-600">
              Payment Verified! PDFs Unlocked
            </h1>
            <p className="text-sm text-slate-500">
              Order <strong>{order.orderNumber}</strong> is complete. Download your e-books below or anytime in My Library.
            </p>
          </div>
        ) : order.status === 'REJECTED' ? (
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center mx-auto">
              <XCircle className="w-9 h-9" />
            </div>
            <h1 className="text-2xl font-extrabold text-rose-600">Payment Rejected</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Reason: {order.rejectionReason || 'Transaction could not be verified.'}
            </p>
            <Link
              to={`/checkout?orderId=${order.orderId}`}
              className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
            >
              Resubmit Valid bKash Payment <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center mx-auto">
              <Clock className="w-9 h-9" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              {order.status === 'PENDING_VERIFICATION'
                ? 'Payment Pending Verification'
                : 'Awaiting bKash Payment'}
            </h1>
            <p className="text-sm text-slate-500 max-w-lg mx-auto">
              Order <strong>{order.orderNumber}</strong> ({formatPrice(order.totalAmount, settings.currencySymbol)}) is currently{' '}
              <span className="font-bold text-amber-600">{order.status}</span>. As soon as our team verifies your bKash TrxID, your Download PDF button will unlock automatically.
            </p>
          </div>
        )}

        {/* Payment Summary */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-slate-400 block">Order Number</span>
            <span className="font-mono font-bold">{order.orderNumber}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Amount</span>
            <span className="font-bold">{formatPrice(order.totalAmount, settings.currencySymbol)}</span>
          </div>
          <div>
            <span className="text-slate-400 block">bKash TrxID</span>
            <span className="font-mono font-bold">{order.paymentDetails?.trxId || '—'}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Status</span>
            <span className="font-bold">{order.status}</span>
          </div>
        </div>

        {/* Book List + Instant Download Buttons (ONLY rendered when PAID) */}
        <div className="space-y-3">
          <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500">
            Ordered Books
          </h3>
          {order.items.map((item) => (
            <div
              key={item.bookId}
              className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
            >
              <div>
                <div className="font-bold text-sm">{item.title}</div>
                <div className="text-xs text-slate-500">by {item.author}</div>
              </div>

              {order.status === 'PAID' ? (
                <button
                  onClick={() => handleDownload(item.bookId)}
                  disabled={downloadingId === item.bookId}
                  style={{ backgroundColor: settings.primaryColor }}
                  className="px-4 py-2.5 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 shrink-0"
                >
                  <Download className="w-4 h-4" />
                  {downloadingId === item.bookId ? 'Preparing...' : 'Download PDF'}
                </button>
              ) : (
                <span className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-500">
                  Locked until PAID
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap justify-between gap-3">
          <Link
            to="/library"
            className="inline-flex items-center gap-2 text-sm font-bold text-brand-primary hover:underline"
          >
            <Library className="w-4 h-4" /> Go to My Library
          </Link>
          <Link to="/profile" className="text-sm text-slate-500 hover:underline">
            View All Orders
          </Link>
        </div>
      </div>
    </div>
  );
};