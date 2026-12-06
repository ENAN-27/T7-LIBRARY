import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Book, Category } from '../../types';
import { fetchCategories, fetchPublishedBooks } from '../../services/bookService';
import { BookCard } from '../../components/common/BookCard';
import { SkeletonCard } from '../../components/common/SkeletonCard';
import { getEffectivePrice } from '../../utils/formatters';
import { useSettings } from '../../contexts/SettingsContext';

export const CatalogPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings } = useSettings();

  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [queryText, setQueryText] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'ALL');
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'latest');
  const [maxPrice, setMaxPrice] = useState<number>(5000);
  const [onlyOffers, setOnlyOffers] = useState(searchParams.get('offers') === 'true');

  useEffect(() => {
    Promise.all([fetchPublishedBooks(), fetchCategories()])
      .then(([b, c]) => {
        setBooks(b);
        setCategories(c.filter((item) => item.isActive));
        const highest = Math.max(500, ...b.map((item) => item.price || 0));
        setMaxPrice(highest);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const q = searchParams.get('q');
    const cat = searchParams.get('category');
    const sort = searchParams.get('sort');
    if (q !== null) setQueryText(q);
    if (cat !== null) setSelectedCategory(cat);
    if (sort !== null) setSortBy(sort);
  }, [searchParams]);

  const ceilingPrice = useMemo(
    () => Math.max(500, ...books.map((b) => b.price || 0)),
    [books]
  );

  const filteredBooks = useMemo(() => {
    return books
      .filter((book) => {
        if (selectedCategory !== 'ALL' && book.categoryId !== selectedCategory) return false;
        const effective = getEffectivePrice(book.price, book.discountPrice);
        if (effective > maxPrice) return false;
        if (onlyOffers && !(book.discountPrice && book.discountPrice < book.price)) return false;
        if (queryText.trim()) {
          const q = queryText.toLowerCase();
          const matchTitle = book.title.toLowerCase().includes(q);
          const matchAuthor = book.author.toLowerCase().includes(q);
          const matchCat = book.categoryName.toLowerCase().includes(q);
          if (!matchTitle && !matchAuthor && !matchCat) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'bestselling') return (b.salesCount || 0) - (a.salesCount || 0);
        if (sortBy === 'popular') return (b.downloadCount || 0) - (a.downloadCount || 0);
        if (sortBy === 'price_asc') {
          return getEffectivePrice(a.price, a.discountPrice) - getEffectivePrice(b.price, b.discountPrice);
        }
        if (sortBy === 'price_desc') {
          return getEffectivePrice(b.price, b.discountPrice) - getEffectivePrice(a.price, a.discountPrice);
        }
        return 0; // default 'latest' already ordered by createdAt desc
      });
  }, [books, selectedCategory, maxPrice, onlyOffers, queryText, sortBy]);

  const resetFilters = () => {
    setQueryText('');
    setSelectedCategory('ALL');
    setSortBy('latest');
    setMaxPrice(ceilingPrice);
    setOnlyOffers(false);
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            Explore Digital Library
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Showing {filteredBooks.length} PDF e-books ready for instant download
          </p>
        </div>

        {/* Sort Select */}
        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-500 uppercase">Sort by:</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 outline-none"
          >
            <option value="latest">Latest Arrivals</option>
            <option value="bestselling">Bestselling</option>
            <option value="popular">Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Filters */}
        <aside className="space-y-6 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 h-fit">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-brand-primary" /> Filters
            </span>
            <button
              onClick={resetFilters}
              className="text-xs text-rose-600 hover:underline flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Reset
            </button>
          </div>

          {/* Search Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">
              Search Title / Author
            </label>
            <div className="relative">
              <input
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Type keyword..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* Categories */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">
              Category
            </label>
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              <button
                onClick={() => setSelectedCategory('ALL')}
                className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-colors ${
                  selectedCategory === 'ALL'
                    ? 'bg-brand-primary text-white font-semibold'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-colors ${
                    selectedCategory === cat.id
                      ? 'bg-brand-primary text-white font-semibold'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Max Price Range */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold mb-2">
              <span className="text-slate-500 uppercase">Max Price</span>
              <span className="text-brand-primary">
                {settings.currencySymbol}
                {maxPrice}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={ceilingPrice}
              step={10}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-teal-600"
            />
          </div>

          {/* Special Offers Checkbox */}
          <label className="flex items-center gap-2.5 text-sm cursor-pointer pt-2 border-t border-slate-100 dark:border-slate-800">
            <input
              type="checkbox"
              checked={onlyOffers}
              onChange={(e) => setOnlyOffers(e.target.checked)}
              className="rounded text-teal-600"
            />
            <span>Discounted Books Only</span>
          </label>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-3">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <SkeletonCard key={n} />
              ))}
            </div>
          ) : filteredBooks.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
              <p className="text-lg font-bold">No matching books found</p>
              <p className="text-sm text-slate-500">
                Try clearing filters or searching with a different title or author name.
              </p>
              <button
                onClick={resetFilters}
                style={{ backgroundColor: settings.primaryColor }}
                className="px-5 py-2.5 rounded-xl text-white text-sm font-semibold"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredBooks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};