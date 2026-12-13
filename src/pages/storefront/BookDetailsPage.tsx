import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ShoppingCart,
  Zap,
  FileText,
  HardDrive,
  BookOpen,
  Globe,
  Star,
  CheckCircle2,
  Eye,
  X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Book, Review } from '../../types';
import {
  fetchBookById,
  fetchBookReviews,
  fetchPublishedBooks,
  addBookReview
} from '../../services/bookService';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { formatDate, formatPrice, getDiscountPercentage, getEffectivePrice } from '../../utils/formatters';
import { BookCard } from '../../components/common/BookCard';
import { BookCover } from '../../components/common/BookCover';

export const BookDetailsPage: React.FC = () => {
  const { bookId } = useParams<{ bookId: string }>();
  return <BookDetails key={bookId} bookId={bookId || ''} />;
};

const BookDetails = ({ bookId }: { bookId: string }) => {
  const navigate = useNavigate();
  const { addToCart, isInCart } = useCart();
  const { currentUser, purchasedBookIds, isAdmin, loading: authLoading } = useAuth();
  const { settings } = useSettings();

  const [book, setBook] = useState<Book | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [relatedBooks, setRelatedBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reviewError, setReviewError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [activePreview, setActivePreview] = useState<string | null>(null);
  const previewDialog = useRef<HTMLDialogElement>(null);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    setLoading(true);
    setBook(null);
    setLoadError(false);
    setReviewError(false);
    setReviews([]);
    setRelatedBooks([]);
    fetchBookById(bookId, isAdmin).then((result) => {
      if (!active) return;
      setBook(result);
      setLoading(false);
      if (!result) return;
      fetchBookReviews(result.id).then((items) => {
        if (active) setReviews(items);
      }).catch(() => { if (active) setReviewError(true); });
      fetchPublishedBooks().then((books) => {
        if (active) setRelatedBooks(books.filter((item) => item.id !== result.id && item.categoryId === result.categoryId).slice(0, 4));
      }).catch(() => {});
    }).catch(() => {
      if (!active) return;
      setLoadError(true);
      setLoading(false);
    });
    return () => { active = false; };
  }, [bookId, isAdmin, authLoading, attempt]);

  useEffect(() => {
    if (activePreview) previewDialog.current?.showModal();
  }, [activePreview]);

  if (loading || authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div role="status" aria-label="Loading book" className="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  if (!book || (!book.isPublished && !isAdmin)) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold">{loadError ? 'Unable to load this book' : 'Book not found'}</h1>
        {loadError && <button type="button" onClick={() => setAttempt(attempt + 1)} className="block mx-auto underline">Try again</button>}
        <Link to="/books" className="text-brand-primary font-semibold underline">
          Back to Bookstore
        </Link>
      </div>
    );
  }

  const isOwned = purchasedBookIds.has(book.id);
  const effectivePrice = getEffectivePrice(book.price, book.discountPrice);
  const discountPct = getDiscountPercentage(book.price, book.discountPrice);

  const handleBuyNow = () => {
    if (!isInCart(book.id)) {
      addToCart(book);
    }
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      toast.error('Please login to post a review.');
      return;
    }
    if (!comment.trim()) return;
    setSubmittingReview(true);
    try {
      await addBookReview({
        bookId: book.id,
        bookTitle: book.title,
        userId: currentUser.uid,
        userName: currentUser.displayName || 'Verified Reader',
        rating,
        comment: comment.trim()
      });
      toast.success('Thank you for your review!');
      setComment('');
      const updated = await fetchBookReviews(book.id);
      setReviews(updated);
    } catch {
      toast.error('Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      {/* Main Book Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 bg-white dark:bg-slate-900 p-6 sm:p-10 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        {/* Left Cover & Preview Thumbnails */}
        <div className="lg:col-span-4 space-y-4">
          <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md">
            <BookCover source={book.coverUrl} title={book.title} width={760} eager />
          </div>

          {book.previewImages && book.previewImages.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase text-slate-500 mb-2 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" /> Sample Preview Pages
              </p>
              <div className="grid grid-cols-4 gap-2">
                {book.previewImages.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActivePreview(img)}
                    className="aspect-[3/4] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 hover:ring-2 ring-brand-primary"
                  >
                    <img src={img} alt={`Preview ${i + 1}`} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Book Metadata & Purchase Actions */}
        <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/books?category=${encodeURIComponent(book.categoryId || '')}`}
                className="px-3 py-1 text-xs font-semibold rounded-full bg-teal-50 dark:bg-teal-950/60 text-brand-primary"
              >
                {book.categoryName}
              </Link>
              <span className="flex items-center gap-1 text-xs font-semibold text-amber-500">
                <Star className="w-4 h-4 fill-amber-400" />
                {(book.ratingAverage || 5).toFixed(1)} ({reviews.length} reviews)
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white leading-tight">
              {book.title}
            </h1>

            <p className="text-base text-slate-600 dark:text-slate-400">
              Author: <span className="font-semibold text-slate-900 dark:text-white">{book.author}</span>
            </p>

            {/* Price Box */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 flex flex-wrap items-baseline gap-4">
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                {formatPrice(effectivePrice, settings.currencySymbol)}
              </span>
              {discountPct > 0 && (
                <>
                  <span className="text-lg text-slate-400 line-through">
                    {formatPrice(book.price, settings.currencySymbol)}
                  </span>
                  <span className="px-2.5 py-1 text-xs font-bold bg-rose-600 text-white rounded-lg">
                    Save {discountPct}%
                  </span>
                </>
              )}
            </div>

            {/* Technical Specs Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-400 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> Format
                </div>
                <div className="font-bold text-sm mt-0.5 uppercase">{book.fileFormat || 'PDF'}</div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-400 flex items-center gap-1">
                  <HardDrive className="w-3.5 h-3.5" /> File Size
                </div>
                <div className="font-bold text-sm mt-0.5">{book.fileSize || '—'}</div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-400 flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" /> Pages
                </div>
                <div className="font-bold text-sm mt-0.5">{book.pages || '—'} Pages</div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-400 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5" /> Language
                </div>
                <div className="font-bold text-sm mt-0.5">{book.language || 'Bangla / English'}</div>
              </div>
            </div>

            {/* Description */}
            <div className="pt-2">
              <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500 mb-2">
                About This Book
              </h3>
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                {book.description}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-3">
            {!book.isPublished ? <p className="text-sm font-semibold text-slate-500">Draft preview · Not available to buy</p> : isOwned ? (
              <button
                onClick={() => navigate('/library')}
                className="px-8 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center gap-2 shadow-lg"
              >
                <CheckCircle2 className="w-5 h-5" />
                Already Owned — Go to My Library
              </button>
            ) : (
              <>
                <button
                  onClick={handleBuyNow}
                  style={{ backgroundColor: settings.primaryColor }}
                  className="px-8 py-4 rounded-2xl text-white font-bold text-sm inline-flex items-center gap-2 hover:opacity-90 shadow-lg"
                >
                  <Zap className="w-4 h-4" />
                  Buy Now with bKash
                </button>
                <button
                  onClick={() => isInCart(book.id) ? navigate('/cart') : addToCart(book)}
                  className="px-6 py-4 rounded-2xl border border-slate-300 dark:border-slate-700 font-bold text-sm inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {isInCart(book.id) ? 'View Cart' : 'Add to Cart'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Preview Lightbox Modal */}
      {activePreview && (
        <dialog ref={previewDialog} aria-label="Book sample page" onClose={() => setActivePreview(null)}
          onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
          className="m-auto overflow-visible max-w-[calc(100%-2rem)] rounded-xl bg-transparent backdrop:bg-black/85">
          <button type="button" autoFocus aria-label="Close sample page" onClick={() => previewDialog.current?.close()}
            className="absolute right-2 top-2 rounded-full bg-slate-900 text-white p-2"><X size={20} /></button>
          <img
            src={activePreview}
            alt="Preview Page"
            className="max-h-[90vh] max-w-full rounded-xl shadow-2xl"
          />
        </dialog>
      )}

      {/* Customer Reviews Section */}
      {book.isPublished && <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 h-fit">
          <h3 className="font-bold text-lg mb-4">Write a Review</h3>
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Rating
              </label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm"
              >
                <option value={5}>5 Stars — Excellent</option>
                <option value={4}>4 Stars — Very Good</option>
                <option value={3}>3 Stars — Good</option>
                <option value={2}>2 Stars — Fair</option>
                <option value={1}>1 Star — Poor</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Your Feedback
              </label>
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share how this PDF helped your studies..."
                className="w-full p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              style={{ backgroundColor: settings.primaryColor }}
              className="w-full py-3 rounded-xl text-white font-bold text-sm disabled:opacity-60"
            >
              {submittingReview ? 'Submitting...' : 'Post Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h3 className="font-bold text-lg">Reader Reviews ({reviews.length})</h3>
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
              {reviewError ? 'Reader reviews are temporarily unavailable.' : 'No reviews yet. Be the first to review this book!'}
            </p>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">{rev.userName}</span>
                  <span className="text-xs text-slate-400">{formatDate(rev.createdAt)}</span>
                </div>
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="w-3.5 h-3.5 fill-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>}

      {/* Related Books */}
      {relatedBooks.length > 0 && (
        <section>
          <h3 className="text-2xl font-extrabold mb-6">Related Books</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedBooks.map((item) => (
              <BookCard key={item.id} book={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
