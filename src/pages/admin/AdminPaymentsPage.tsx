import React, { useEffect, useState } from 'react';
import { Save, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSettings } from '../../contexts/SettingsContext';
import { saveSiteSettings } from '../../services/settingsService';
import { fetchAllOrdersAdmin, adminVerifyPayment } from '../../services/orderService';
import { Order } from '../../types';
import { formatPrice } from '../../utils/formatters';

export const AdminPaymentsPage: React.FC = () => {
  const { settings } = useSettings();

  const [bkashMode, setBkashMode] = useState<'MANUAL' | 'API'>(settings.bkashMode);
  const [bkashNumber, setBkashNumber] = useState(settings.bkashNumber);
  const [bkashAccountType, setBkashAccountType] = useState<'Personal' | 'Merchant' | 'Agent'>(
    settings.bkashAccountType
  );
  const [bkashInstructions, setBkashInstructions] = useState(settings.bkashInstructions);
  const [saving, setSaving] = useState(false);
  const [pendingOrders, setPendingOrders] = useState<Order[]>([]);

  useEffect(() => {
    setBkashMode(settings.bkashMode);
    setBkashNumber(settings.bkashNumber);
    setBkashAccountType(settings.bkashAccountType);
    setBkashInstructions(settings.bkashInstructions);
  }, [settings]);

  const loadPending = async () => {
    const all = await fetchAllOrdersAdmin();
    setPendingOrders(all.filter((o) => o.status === 'PENDING_VERIFICATION'));
  };

  useEffect(() => {
    loadPending();
  }, []);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSiteSettings({
        bkashMode,
        bkashNumber: bkashNumber.trim(),
        bkashAccountType,
        bkashInstructions
      });
      toast.success('bKash payment configuration saved!');
    } catch {
      toast.error('Failed to save bKash settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async (orderId: string, decision: 'APPROVE' | 'REJECT') => {
    const note = decision === 'REJECT' ? window.prompt('Rejection reason:') || '' : '';
    try {
      await adminVerifyPayment(orderId, decision, note);
      toast.success(`Payment ${decision === 'APPROVE' ? 'Approved' : 'Rejected'}`);
      loadPending();
    } catch (err: any) {
      toast.error(err.message || 'Verification failed.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold">bKash Payment Configuration & Verification</h1>
        <p className="text-xs text-slate-500">
          Manage your bKash Send Money number, Official Gateway toggle, and pending TrxID queue
        </p>
      </div>

      {/* Pending Verification Queue */}
      <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/50 rounded-2xl p-6 space-y-4">
        <h2 className="font-bold text-base text-amber-600">
          Pending Verification Queue ({pendingOrders.length})
        </h2>
        {pendingOrders.length === 0 ? (
          <p className="text-xs text-slate-500">No payments waiting for verification right now.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingOrders.map((ord) => (
              <div
                key={ord.orderId}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs"
              >
                <div className="flex justify-between font-bold">
                  <span className="font-mono">{ord.orderNumber}</span>
                  <span className="text-base text-pink-600">{formatPrice(ord.totalAmount)}</span>
                </div>
                <div className="space-y-1 text-slate-600 dark:text-slate-300">
                  <div>Customer: {ord.customerName} ({ord.customerEmail})</div>
                  <div>Sender Number: <strong>{ord.paymentDetails?.senderNumber}</strong></div>
                  <div>
                    Transaction ID:{' '}
                    <span className="font-mono font-extrabold bg-pink-50 dark:bg-pink-950/50 text-pink-600 px-2 py-0.5 rounded">
                      {ord.paymentDetails?.trxId}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => handleVerify(ord.orderId, 'APPROVE')}
                    className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center justify-center gap-1"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Approve & Unlock PDF
                  </button>
                  <button
                    onClick={() => handleVerify(ord.orderId, 'REJECT')}
                    className="py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold inline-flex items-center justify-center gap-1"
                  >
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment Settings Form */}
      <form
        onSubmit={handleSaveConfig}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 max-w-2xl"
      >
        <h2 className="font-bold text-base">bKash Gateway Mode & Account Details</h2>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
            Active Payment Mode
          </label>
          <select
            value={bkashMode}
            onChange={(e) => setBkashMode(e.target.value as 'MANUAL' | 'API')}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm"
          >
            <option value="MANUAL">MANUAL bKash Send Money (Recommended without Merchant API)</option>
            <option value="API">Official bKash Tokenized Checkout API (Requires Server Secrets)</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
              bKash Payment Number
            </label>
            <input
              type="text"
              required
              value={bkashNumber}
              onChange={(e) => setBkashNumber(e.target.value)}
              placeholder="017XXXXXXXX"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
              Account Type
            </label>
            <select
              value={bkashAccountType}
              onChange={(e) => setBkashAccountType(e.target.value as any)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm"
            >
              <option value="Personal">Personal</option>
              <option value="Merchant">Merchant</option>
              <option value="Agent">Agent</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
            Checkout Instructions Displayed to Customers
          </label>
          <textarea
            rows={4}
            value={bkashInstructions}
            onChange={(e) => setBkashInstructions(e.target.value)}
            className="w-full p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm"
          />
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-500">
          <strong>Security Note:</strong> Official bKash API App Key, App Secret, Username, and Password are stored strictly in Firebase Cloud Functions Environment Secrets—never in frontend database documents.
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold inline-flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Payment Settings'}
        </button>
      </form>
    </div>
  );
};