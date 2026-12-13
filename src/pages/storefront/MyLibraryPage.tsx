import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, BookOpen, Library, ShieldCheck, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { requestSecurePdfDownload } from '../../services/orderService';
import { bookPath, formatDate } from '../../utils/formatters';

export const MyLibraryPage: React.FC = () => {
  const { purchasedBooks } = useAuth();
  const { settings } = useSettings();
  const [downloadingBookId, setDownloadingBookId] = useState<string | null>(null);

  const handleDownloadPdf = async (bookId: string) => {
    setDownloadingBookId(bookId);
    try {
      toast.loading('Checking your purchase access...', { id: 'pdf-dl' });
      const res = await requestSecurePdfDownload(bookId);
      toast.success('Opening your PDF download...', { id: 'pdf-dl' });
      window.open(res.downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      toast.error(err.message || 'Download authorization failed.', { id: 'pdf-dl' });
    } finally {
      setDownloadingBookId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
            <Library className="w-7 h-7 text-brand-primary" />
            My Digital Library
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            All your verified PDF purchases are stored here for instant download.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4" />
          Purchase-checked PDF access
        </div>
      </div>

      {purchasedBooks.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center space-y-4">
          <BookOpen className="w-12 h-12 text-slate-400 mx-auto" />
          <h2 className="text-xl font-bold">Your Library is Empty</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Once you purchase a book and your bKash payment is verified, your PDF e-books will appear here automatically.
          </p>
          <Link
            to="/books"
            style={{ backgroundColor: settings.primaryColor }}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white font-bold text-sm"
          >
            Browse E-Books <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {purchasedBooks.map((item) => {
            const maxDl = settings.maxDownloadsPerBook || 10;
            const remaining = Math.max(0, maxDl - (item.downloadCount || 0));

            return (
              <div
                key={item.bookId}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex gap-4 shadow-sm"
              >
                <div className="w-24 aspect-[3/4] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                  {item.coverUrl ? (
                    <img src={item.coverUrl} alt={item.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <BookOpen className="w-8 h-8" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <Link
                      to={bookPath(item.bookId)}
                      className="font-bold text-base line-clamp-2 hover:text-brand-primary"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">by {item.author}</p>
                    <div className="mt-2 space-y-0.5 text-[11px] text-slate-400">
                      <div>Order: {item.orderNumber}</div>
                      <div>Unlocked: {formatDate(item.purchasedAt)}</div>
                      <div>
                        Downloads: {item.downloadCount || 0} / {maxDl} ({remaining} left)
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDownloadPdf(item.bookId)}
                    disabled={downloadingBookId === item.bookId || remaining === 0}
                    style={{ backgroundColor: settings.primaryColor }}
                    className="mt-4 w-full py-2.5 px-3 rounded-xl text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:opacity-90 disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    {downloadingBookId === item.bookId
                      ? 'Generating Link...'
                      : remaining === 0
                      ? 'Limit Reached'
                      : 'Download PDF'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
