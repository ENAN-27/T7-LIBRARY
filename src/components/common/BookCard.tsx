import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, CheckCircle2, BookOpen, Star } from 'lucide-react';
import { Book } from '../../types';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { formatPrice, getDiscountPercentage, getEffectivePrice } from '../../utils/formatters';

interface BookCardProps {
  book: Book;
}

export const BookCard: React.FC<BookCardProps> = ({ book }) => {
  const { addToCart, isInCart } = useCart();
  const { purchasedBookIds } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const isOwned = purchasedBookIds.has(book.id);
  const inCart = isInCart(book.id);
  const effectivePrice = getEffectivePrice(book.price, book.discountPrice);
  const discountPct = getDiscountPercentage(book.price, book.discountPrice);

  return (
    <div className="group bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col">
      <Link to={`/book/${book.id}`} className="relative aspect-[3/4] overflow-hidden bg-slate-100 dark:bg-slate-800">
        {book.coverUrl ? (
          <img
            src={book.coverUrl}
            alt={book.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-slate-400">
            <BookOpen className="w-12 h-12 mb-2 opacity-50" />
            <span className="text-xs font-medium">{book.title}</span>
          </div>
        )}

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {discountPct > 0 && (
            <span className="px-2.5 py-1 text-xs font-bold bg-rose-600 text-white rounded-lg shadow">
              -{discountPct}%
            </span>
          )}
          <span className="px-2 py-0.5 text-[11px] font-semibold bg-slate-900/75 text-white backdrop-blur-sm rounded-md uppercase">
            {book.fileFormat || 'PDF'}
          </span>
        </div>

        {isOwned && (
          <div className="absolute top-3 right-3 px-2.5 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-lg shadow flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Owned
          </div>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-xs font-medium text-brand-primary truncate">
            {book.categoryName}
          </span>
          <span className="flex items-center gap-1 text-xs text-amber-500 font-medium">
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            {(book.ratingAverage || 5).toFixed(1)}
          </span>
        </div>

        <Link
          to={`/book/${book.id}`}
          className="font-bold text-slate-900 dark:text-white line-clamp-2 hover:text-brand-primary transition-colors mb-1"
        >
          {book.title}
        </Link>

        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 line-clamp-1">
          by {book.author}
        </p>

        <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">
              {formatPrice(effectivePrice, settings.currencySymbol)}
            </div>
            {discountPct > 0 && (
              <div className="text-xs text-slate-400 line-through">
                {formatPrice(book.price, settings.currencySymbol)}
              </div>
            )}
          </div>

          {isOwned ? (
            <button
              onClick={() => navigate('/library')}
              className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
            >
              My Library
            </button>
          ) : inCart ? (
            <button
              onClick={() => navigate('/cart')}
              className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-800 dark:bg-slate-700 text-white transition-colors"
            >
              In Cart
            </button>
          ) : (
            <button
              onClick={() => addToCart(book)}
              style={{ backgroundColor: settings.primaryColor }}
              className="px-3.5 py-2 text-xs font-semibold rounded-xl text-white hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-sm"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Add
            </button>
          )}
        </div>
      </div>
    </div>
  );
};