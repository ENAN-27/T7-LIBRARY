import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, ArrowRight, BookOpen } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import { bookPath, formatPrice, getEffectivePrice } from '../../utils/formatters';

export const CartPage: React.FC = () => {
  const { items, removeFromCart, clearCart, subtotal } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-extrabold">Your Cart is Empty</h2>
        <p className="text-sm text-slate-500">
          Explore our PDF bookstore and add books to purchase with bKash.
        </p>
        <Link
          to="/books"
          style={{ backgroundColor: settings.primaryColor }}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white font-bold text-sm"
        >
          Browse Books <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold">Shopping Cart ({items.length})</h1>
        <button onClick={clearCart} className="text-xs font-semibold text-rose-600 hover:underline">
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          {items.map((book) => {
            const effective = getEffectivePrice(book.price, book.discountPrice);
            return (
              <div
                key={book.id}
                className="flex items-center gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                <div className="w-16 h-22 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                  {book.coverUrl ? (
                    <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-20 flex items-center justify-center text-slate-400">
                      <BookOpen className="w-6 h-6" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <Link to={bookPath(book.id)} className="font-bold text-sm sm:text-base hover:text-brand-primary line-clamp-1">
                    {book.title}
                  </Link>
                  <p className="text-xs text-slate-500 mt-0.5">by {book.author}</p>
                  <span className="inline-block mt-1 text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 uppercase font-semibold">
                    {book.fileFormat || 'PDF'} • {book.fileSize || 'Digital'}
                  </span>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-extrabold text-base">
                    {formatPrice(effective, settings.currencySymbol)}
                  </div>
                  {effective < book.price && (
                    <div className="text-xs text-slate-400 line-through">
                      {formatPrice(book.price, settings.currencySymbol)}
                    </div>
                  )}
                  <button
                    onClick={() => removeFromCart(book.id)}
                    className="mt-2 text-xs text-rose-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 h-fit space-y-5">
          <h3 className="font-bold text-lg">Order Summary</h3>
          <div className="space-y-2 text-sm border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex justify-between text-slate-500">
              <span>Books ({items.length})</span>
              <span>{formatPrice(subtotal, settings.currencySymbol)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Delivery</span>
              <span className="text-emerald-600 font-semibold">Instant Digital PDF</span>
            </div>
          </div>

          <div className="flex justify-between items-center text-lg font-extrabold">
            <span>Total Payable</span>
            <span>{formatPrice(subtotal, settings.currencySymbol)}</span>
          </div>

          <button
            onClick={() => navigate('/checkout')}
            style={{ backgroundColor: settings.primaryColor }}
            className="w-full py-3.5 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 shadow-md"
          >
            Proceed to bKash Checkout <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
