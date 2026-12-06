import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  Flame,
  Clock,
  Tag,
  ThumbsUp,
  Star,
  Send,
  BookOpen,
  ShieldCheck,
  Zap
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useSettings } from '../../contexts/SettingsContext';
import { Book, Category, Review } from '../../types';
import {
  fetchPublishedBooks,
  fetchCategories,
  fetchRecentReviews,
  subscribeNewsletter
} from '../../services/bookService';
import { BookCard } from '../../components/common/BookCard';
import { SkeletonCard } from '../../components/common/SkeletonCard';

export const HomePage: React.FC = () => {
  const { settings, cms } = useSettings();
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      try {
        const [allBooks, allCats, recentRevs] = await Promise.all([
          fetchPublishedBooks(),
          fetchCategories(),
          fetchRecentReviews()
        ]);
        if (!active) return;
        setBooks(allBooks);
        setCategories(allCats.filter((c) => c.isActive));
        setReviews(recentRevs);
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const featuredBooks = books.filter((b) => b.isFeatured).slice(0, 4);
  const bestsellingBooks = [...books].sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0)).slice(0, 4);
  const recentBooks = books.slice(0, 4);
  const specialOfferBooks = books
    .filter((b) => b.isSpecialOffer || (b.discountPrice && b.discountPrice < b.price))
    .slice(0, 4);
  const recommendedBooks = books.filter((b) => b.isRecommended).slice(0, 4);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      await subscribeNewsletter(newsletterEmail);
      toast.success('Subscribed to T7 Library updates!');
      setNewsletterEmail('');
    } catch {
      toast.error('Could not subscribe right now. Please try again.');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="space-y-16 pb-12">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        {cms.heroBannerUrl && (
          <img
            src={cms.heroBannerUrl}
            alt="T7 Library Banner"
            className="absolute inset-0 w-full h-full object-cover opacity-25"
          />
        )}
        <div
          style={{
            background: `linear-gradient(135deg, ${settings.primaryColor}ee 0%, #0f172af2 100%)`
          }}
          className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24"
        >
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/15 text-xs font-semibold">
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span>{settings.tagline}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {cms.heroTitle}
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              {cms.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/books"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-slate-900 font-bold text-sm hover:bg-slate-100 transition-all shadow-lg"
              >
                {cms.heroCtaText || 'Browse All Books'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/library"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm transition-all"
              >
                <BookOpen className="w-4 h-4" />
                My Library
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/15 max-w-lg text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Verified bKash</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Instant PDF Unlock</span>
              </div>
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-sky-300 shrink-0" />
                <span>High-Quality Print PDF</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* POPULAR CATEGORIES */}
        {cms.showCategories && categories.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  Popular Categories
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Find study guides and PDF e-books by subject
                </p>
              </div>
              <Link
                to="/books"
                className="text-sm font-semibold text-brand-primary hover:underline flex items-center gap-1"
              >
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/books?category=${encodeURIComponent(cat.id)}`}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-primary hover:shadow-md transition-all group"
                >
                  <div className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-brand-primary transition-colors">
                    {cat.name}
                  </div>
                  {cat.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                      {cat.description}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* FEATURED BOOKS */}
        {cms.showFeatured && (
          <BookSection
            title="Featured Books"
            subtitle="Handpicked essential reads curated by T7 Library"
            icon={<Sparkles className="w-5 h-5 text-amber-500" />}
            books={featuredBooks.length > 0 ? featuredBooks : recentBooks}
            loading={loading}
            linkTo="/books"
          />
        )}

        {/* BESTSELLING BOOKS */}
        {cms.showBestsellers && (
          <BookSection
            title="Bestselling Books"
            subtitle="Most purchased PDFs by students across Bangladesh"
            icon={<Flame className="w-5 h-5 text-rose-500" />}
            books={bestsellingBooks}
            loading={loading}
            linkTo="/books?sort=bestselling"
          />
        )}

        {/* SPECIAL OFFERS */}
        {cms.showSpecialOffers && specialOfferBooks.length > 0 && (
          <BookSection
            title="Special Discount Offers"
            subtitle="Limited-time price drops on top study guides"
            icon={<Tag className="w-5 h-5 text-emerald-500" />}
            books={specialOfferBooks}
            loading={loading}
            linkTo="/books?offers=true"
          />
        )}

        {/* RECENTLY ADDED */}
        {cms.showRecent && (
          <BookSection
            title="Recently Added"
            subtitle="Fresh releases uploaded to our digital shelves"
            icon={<Clock className="w-5 h-5 text-sky-500" />}
            books={recentBooks}
            loading={loading}
            linkTo="/books?sort=latest"
          />
        )}

        {/* RECOMMENDED BOOKS */}
        {cms.showRecommended && recommendedBooks.length > 0 && (
          <BookSection
            title="Recommended For You"
            subtitle="Top-rated resources for exam & career success"
            icon={<ThumbsUp className="w-5 h-5 text-indigo-500" />}
            books={recommendedBooks}
            loading={loading}
            linkTo="/books?sort=popular"
          />
        )}

        {/* CUSTOMER REVIEWS */}
        {cms.showReviews && reviews.length > 0 && (
          <section>
            <div className="mb-6">
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                What Readers Say
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Verified feedback from T7 Library students and readers
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    "{rev.comment}"
                  </p>
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">{rev.userName}</span>
                    {rev.bookTitle && (
                      <span className="text-slate-400 truncate max-w-[160px]">{rev.bookTitle}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* NEWSLETTER */}
        {cms.showNewsletter && (
          <section
            style={{ backgroundColor: settings.primaryColor }}
            className="rounded-3xl p-8 md:p-12 text-white flex flex-col lg:flex-row items-center justify-between gap-8"
          >
            <div className="space-y-2 max-w-xl">
              <h3 className="text-2xl sm:text-3xl font-extrabold">
                Get New Book Releases & Exam PDF Alerts
              </h3>
              <p className="text-sm text-white/85">
                Subscribe to receive instant notifications when new BCS, Admission, and Programming PDFs drop.
              </p>
            </div>
            <form onSubmit={handleNewsletter} className="w-full lg:w-auto flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address..."
                className="px-4 py-3.5 rounded-xl bg-white text-slate-900 text-sm w-full sm:w-72 outline-none"
              />
              <button
                type="submit"
                disabled={subscribing}
                className="px-6 py-3.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {subscribing ? 'Joining...' : 'Subscribe'}
              </button>
            </form>
          </section>
        )}
      </div>
    </div>
  );
};

interface BookSectionProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  books: Book[];
  loading: boolean;
  linkTo: string;
}

const BookSection: React.FC<BookSectionProps> = ({
  title,
  subtitle,
  icon,
  books,
  loading,
  linkTo
}) => {
  return (
    <section>
      <div className="flex items-end justify-between mb-6 gap-4">
        <div>
          <div className="flex items-center gap-2">
            {icon}
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">{title}</h2>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
        </div>
        <Link
          to={linkTo}
          className="text-sm font-semibold text-brand-primary hover:underline flex items-center gap-1 shrink-0"
        >
          See All <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <SkeletonCard key={n} />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="p-10 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
          No books available in this section yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </section>
  );
};