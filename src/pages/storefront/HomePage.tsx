import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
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
import { BookCover } from '../../components/common/BookCover';
import { AnnouncementBar, HomepageFaq, HomepageSupport, NoticeBoard, OffersSection } from '../../components/common/HomepageSections';
import type { HomepageContent } from '../../types/homepage';
import { bookPath } from '../../utils/formatters';

export const HomePage: React.FC = () => {
  const { settings, cms } = useSettings();
  const homepage = useOutletContext<HomepageContent>();
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [booksError, setBooksError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setBooksError(false);
    fetchPublishedBooks().then((items) => { if (active) setBooks(items); })
      .catch(() => { if (active) setBooksError(true); })
      .finally(() => { if (active) setLoading(false); });
    fetchCategories().then((items) => { if (active) setCategories(items.filter((category) => category.isActive)); }).catch(() => {});
    fetchRecentReviews().then((items) => { if (active) setReviews(items); }).catch(() => {});
    return () => {
      active = false;
    };
  }, [attempt]);

  const recentBooks = books.slice(0, 4);
  const legacyFeatured = books.filter((book) => book.isFeatured).slice(0, 4);
  const bookIndex = new Map(books.map((book) => [book.id, book]));
  const manual = homepage.featuredBookIds !== null;
  const featuredBooks = homepage.featuredBookIds ? homepage.featuredBookIds.flatMap((id) => {
    const book = bookIndex.get(id);
    return book ? [book] : [];
  }) : legacyFeatured.length ? legacyFeatured : recentBooks;
  const spotlight = (manual || cms.showFeatured) ? featuredBooks[0] : undefined;
  const bestsellingBooks = [...books].sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0)).slice(0, 4);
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
    <div className="pb-14 sm:pb-20">
      <AnnouncementBar announcement={homepage.announcement} />
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        {cms.heroBannerUrl && (
          <img
            src={cms.heroBannerUrl}
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-25"
          />
        )}
        <div
          style={{
            background: `radial-gradient(ellipse at 90% 20%, ${settings.primaryColor}73, transparent 60%), linear-gradient(135deg, #102645f2 0%, #070e1ef2 75%)`
          }}
          className="relative"
        >
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:py-20 lg:grid-cols-[3fr_2fr] lg:items-center lg:px-8">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/15 text-xs font-semibold">
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span>{settings.tagline}</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08] break-words">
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

            <div className="flex flex-wrap gap-x-5 gap-y-3 pt-6 border-t border-white/15 max-w-lg text-xs sm:text-sm">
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
          <div className="relative hidden min-h-[21rem] items-center justify-center overflow-hidden rounded-[2rem] border border-white/15 bg-[#07162c]/65 p-8 lg:flex">
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_#0e64b566,_transparent_70%)]" />
            <span aria-hidden="true" className="absolute left-5 top-5 text-[11px] font-semibold uppercase tracking-[0.25em] text-cyan-200">The Digital Shelf</span>
            <span aria-hidden="true" className="absolute bottom-0 right-3 select-none text-[9rem] font-black leading-none text-white/5">T7</span>
            {spotlight ? <Link to={bookPath(spotlight.id)} aria-label={`Featured book: ${spotlight.title}`} className="relative flex max-w-[14rem] flex-col items-center gap-3 text-center">
              <span className="block h-56 w-40 overflow-hidden rounded-r-xl rounded-l-sm border border-white/20 shadow-2xl motion-safe:transition-transform motion-safe:hover:-translate-y-1">
                <BookCover source={spotlight.coverUrl} title={spotlight.title} width={400} eager />
              </span>
              <span className="line-clamp-2 text-xs font-semibold text-white/90">{spotlight.title}</span>
            </Link> : <div aria-hidden="true" className="relative w-44 -rotate-6 rounded-r-xl border border-white/20 border-l-[6px] border-l-cyan-300 bg-gradient-to-br from-blue-500 to-slate-950 p-5 pt-12 shadow-2xl">
              <span className="text-5xl font-black tracking-tighter">T7</span>
              <div className="mt-1 text-xs font-semibold uppercase tracking-[0.25em] text-cyan-100">Library</div>
              <div className="mt-12 h-px bg-cyan-100/55" />
              <div className="mt-3 text-[10px] font-semibold uppercase tracking-widest text-cyan-100">Digital Edition</div>
            </div>}
          </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 pt-10 sm:space-y-16 sm:pt-14">
        {(manual || cms.showFeatured) && (featuredBooks.length > 0 || loading) && <BookSection
          title="Featured Books" subtitle="A curated selection from the T7 Library shelves"
          icon={<Sparkles className="w-5 h-5 text-amber-500" />} books={featuredBooks} loading={loading} linkTo="/books"
        />}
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

        {booksError ? <section role="alert" className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-sm">The book catalogue is temporarily unavailable.</p>
          <button type="button" className="mt-2 font-semibold underline" onClick={() => setAttempt(attempt + 1)}>Try again</button>
        </section> : <BookSection title="All Books" subtitle="Browse the digital catalogue" icon={<BookOpen className="w-5 h-5 text-brand-primary" />}
          books={books.slice(0, 8)} loading={loading} linkTo="/books" />}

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

        <OffersSection offers={homepage.entries.filter((entry) => entry.kind === 'offer')} books={books} />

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
                aria-label="Email address for bookstore updates"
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
        <NoticeBoard notices={homepage.entries.filter((entry) => entry.kind === 'notice')} />
        <HomepageFaq entries={homepage.entries.filter((entry) => entry.kind === 'faq' && entry.onHomepage)} />
        <HomepageSupport support={homepage.support} />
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
