import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Copy,
  Check,
  ShieldCheck,
  Smartphone,
  AlertCircle,
  ArrowRight,
  Tag
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import { formatPrice, getEffectivePrice } from '../../utils/formatters';
import {
  createServerOrder,
  submitManualBkash,
  initOfficialBkash,
  executeOfficialBkash,
  fetchOrderById
} from '../../services/orderService';
import { Order } from '../../types';

export const CheckoutPage: React.FC = () => {
  const { items, subtotal, clearCart } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // If user resumes an existing AWAITING_PAYMENT order via ?orderId=xxx
  const resumeOrderId = searchParams.get('orderId');
  const bkashCallbackPaymentID = searchParams.get('paymentID');
  const bkashCallbackStatus = searchParams.get('status');

  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [creatingOrder, setCreatingOrder] = useState(false);

  // Manual bKash form state
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [copied, setCopied] = useState(false);

  // Load existing order if resuming or handling official bKash redirect callback
  useEffect(() => {
    if (!resumeOrderId) return;
    fetchOrderById(resumeOrderId).then(async (ord) => {
      if (!ord) return;
      setActiveOrder(ord);
      setPaidAmount(String(ord.totalAmount));

      // Handle Official bKash Gateway Callback
      if (bkashCallbackPaymentID && bkashCallbackStatus === 'success' && ord.status !== 'PAID') {
        try {
          toast.loading('Verifying bKash transaction...', { id: 'bkash-exec' });
          await executeOfficialBkash(ord.orderId, bkashCallbackPaymentID);
          toast.success('Payment verified! Books unlocked.', { id: 'bkash-exec' });
          clearCart();
          navigate(`/order-confirmation/${ord.orderId}`);
        } catch (err: any) {
          toast.error(err.message || 'bKash verification failed.', { id: 'bkash-exec' });
        }
      }
    });
  }, [resumeOrderId, bkashCallbackPaymentID, bkashCallbackStatus]);

  const handleCopyNumber = () => {
    navigator.clipboard.writeText(settings.bkashNumber);
    setCopied(true);
    toast.success('bKash number copied!');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleCreateOrder = async () => {
    if (items.length === 0) return;
    setCreatingOrder(true);
    try {
      const bookIds = items.map((b) => b.id);
      const res = await createServerOrder(bookIds, couponCode.trim() || undefined);

      // If 100% free book order, server immediately marks PAID and unlocks library
      if (res.status === 'PAID') {
        clearCart();
        toast.success('Free e-book added to My Library!');
        navigate(`/order-confirmation/${res.orderId}`);
        return;
      }

      const created = await fetchOrderById(res.orderId);
      setActiveOrder(created);
      setPaidAmount(String(res.totalAmount));
      clearCart();
      toast.success(`Order ${res.orderNumber} created! Complete bKash payment below.`);
    } catch (err: any) {
      toast.error(err.message || 'Could not create order.');
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleOfficialBkashStart = async () => {
    if (!activeOrder) return;
    setSubmittingPayment(true);
    try {
      const callbackURL = `${window.location.origin}/checkout?orderId=${activeOrder.orderId}`;
      const res = await initOfficialBkash(activeOrder.orderId, callbackURL);
      window.location.href = res.bkashURL;
    } catch (err: any) {
      toast.error(err.message || 'Official bKash API unavailable.');
      setSubmittingPayment(false);
    }
  };

  const handleManualBkashSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;

    setSubmittingPayment(true);
    try {
      await submitManualBkash({
        orderId: activeOrder.orderId,
        senderNumber: senderNumber.trim(),
        trxId: trxId.trim().toUpperCase(),
        paidAmount: Number(paidAmount)
      });
      toast.success('Payment submitted for admin verification!');
      navigate(`/order-confirmation/${activeOrder.orderId}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit payment details.');
    } finally {
      setSubmittingPayment(false);
    }
  };

  if (!activeOrder && items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold">No items to checkout</h2>
        <button
          onClick={() => navigate('/books')}
          style={{ backgroundColor: settings.primaryColor }}
          className="px-6 py-3 rounded-xl text-white font-bold text-sm"
        >
          Browse Books
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-2xl sm:text-3xl font-extrabold mb-2">Secure bKash Checkout</h1>
      <p className="text-sm text-slate-500 mb-8">
        Verified digital delivery • PDFs unlock automatically upon payment approval
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Payment Workflow */}
        <div className="lg:col-span-7 space-y-6">
          {!activeOrder ? (
            /* STEP 1: Confirm Order & Optional Promo Code */
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5">
              <h2 className="text-lg font-bold">Step 1: Confirm Order & Promo Code</h2>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-2">
                  Promo / Coupon Code (Optional)
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="Enter promo code if available"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm uppercase outline-none"
                    />
                    <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </div>

              <button
                onClick={handleCreateOrder}
                disabled={creatingOrder}
                style={{ backgroundColor: settings.primaryColor }}
                className="w-full py-4 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 shadow-lg disabled:opacity-60"
              >
                {creatingOrder ? 'Creating Secure Order...' : 'Generate Order & Proceed to bKash'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : settings.bkashMode === 'API' ? (
            /* STEP 2A: Official bKash Tokenized Checkout API */
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-pink-200 dark:border-pink-900/50 space-y-5">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-pink-600 text-white text-xs font-bold">
                  Official bKash Gateway
                </span>
                <span className="text-xs font-mono text-slate-500">Order: {activeOrder.orderNumber}</span>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300">
                Click below to pay <strong>{formatPrice(activeOrder.totalAmount, settings.currencySymbol)}</strong> securely via bKash. Your PDFs will unlock automatically immediately upon completion.
              </p>

              <button
                onClick={handleOfficialBkashStart}
                disabled={submittingPayment}
                className="w-full py-4 rounded-xl bg-[#E2136E] hover:bg-[#c80f60] text-white font-bold text-sm shadow-lg"
              >
                {submittingPayment ? 'Connecting to bKash...' : `Pay ${formatPrice(activeOrder.totalAmount)} with bKash`}
              </button>
            </div>
          ) : (
            /* STEP 2B: Manual bKash Send Money Mode */
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-pink-200 dark:border-pink-900/40 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-lg bg-[#E2136E] text-white text-xs font-extrabold">
                    MANUAL bKash SEND MONEY
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    ({settings.bkashAccountType})
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300">
                  Order ID: {activeOrder.orderNumber}
                </span>
              </div>

              {/* Payment Number Copy Box */}
              <div className="p-4 rounded-2xl bg-pink-50 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-pink-700 dark:text-pink-300 uppercase">
                    Send Money To ({settings.bkashAccountType})
                  </div>
                  <div className="text-2xl font-extrabold tracking-wider text-slate-900 dark:text-white mt-0.5">
                    {settings.bkashNumber}
                  </div>
                  <div className="text-xs font-bold text-pink-700 dark:text-pink-300 mt-1">
                    Exact Amount: {formatPrice(activeOrder.totalAmount, settings.currencySymbol)}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyNumber}
                  className="px-4 py-2.5 rounded-xl bg-[#E2136E] hover:bg-[#c80f60] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied!' : 'Copy Number'}
                </button>
              </div>

              {/* Instructions */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                {settings.bkashInstructions}
              </div>

              {/* Verification Form */}
              <form onSubmit={handleManualBkashSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                      Your bKash Sender Number *
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        required
                        pattern="01[3-9][0-9]{8}"
                        value={senderNumber}
                        onChange={(e) => setSenderNumber(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="w-full pl-9 pr-3 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm outline-none"
                      />
                      <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                      bKash Transaction ID (TrxID) *
                    </label>
                    <input
                      type="text"
                      required
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                      placeholder="e.g. BHG74K92LP"
                      className="w-full px-3.5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-mono uppercase outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                      Order Reference
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={activeOrder.orderNumber}
                      className="w-full px-3.5 py-3 rounded-xl bg-slate-200/70 dark:bg-slate-800/40 text-sm font-mono text-slate-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                      Paid Amount (BDT) *
                    </label>
                    <input
                      type="number"
                      required
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(e.target.value)}
                      className="w-full px-3.5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-3 rounded-xl">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Orders remain in <strong>PENDING_VERIFICATION</strong> until verified. Duplicate or fake Transaction IDs are automatically rejected.
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submittingPayment}
                  className="w-full py-4 rounded-xl bg-[#E2136E] hover:bg-[#c80f60] text-white font-bold text-sm shadow-lg disabled:opacity-60"
                >
                  {submittingPayment ? 'Submitting Transaction...' : 'Submit bKash Payment for Verification'}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Right Column: Order Items */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 h-fit space-y-4">
          <h3 className="font-bold text-lg">Order Breakdown</h3>

          <div className="space-y-3 divide-y divide-slate-100 dark:divide-slate-800">
            {(activeOrder ? activeOrder.items : items).map((item: any) => {
              const id = item.bookId || item.id;
              const price =
                item.effectivePrice !== undefined
                  ? item.effectivePrice
                  : getEffectivePrice(item.price, item.discountPrice);
              return (
                <div key={id} className="pt-3 first:pt-0 flex justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <div className="font-semibold line-clamp-1">{item.title}</div>
                    <div className="text-xs text-slate-400">PDF Digital License</div>
                  </div>
                  <div className="font-bold shrink-0">
                    {formatPrice(price, settings.currencySymbol)}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 text-sm">
            {activeOrder && activeOrder.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Promo Discount ({activeOrder.appliedCoupon})</span>
                <span>-{formatPrice(activeOrder.discountAmount, settings.currencySymbol)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-extrabold pt-1">
              <span>Total Amount</span>
              <span>
                {formatPrice(
                  activeOrder ? activeOrder.totalAmount : subtotal,
                  settings.currencySymbol
                )}
              </span>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Protected by server-side price & ownership validation</span>
          </div>
        </div>
      </div>
    </div>
  );
};