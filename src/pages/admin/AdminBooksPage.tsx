import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit2, Trash2, Eye, EyeOff, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Book, Category } from '../../types';
import {
  fetchAllBooksAdmin,
  fetchCategories,
  createBook,
  updateBook,
  deleteBook
} from '../../services/bookService';
import { uploadBookImage } from '../../services/cloudinaryUploadService';
import { bookPath, formatPrice, generateSlug } from '../../utils/formatters';
import { BookCover } from '../../components/common/BookCover';

function extractGoogleDriveFileId(value: string): string {
  const input = value.trim();
  if (!input) return '';
  // Accept standard Drive share links and a raw file ID.
  const match = input.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)
    || input.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (match?.[1]) return match[1];
  if (/^[a-zA-Z0-9_-]{20,}$/.test(input)) return input;
  return '';
}

export const AdminBooksPage: React.FC = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  // Form States
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [pages, setPages] = useState('');
  const [language, setLanguage] = useState('Bangla');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isSpecialOffer, setIsSpecialOffer] = useState(false);
  const [isRecommended, setIsRecommended] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [pdfDriveUrl, setPdfDriveUrl] = useState('');
  const [previewFiles, setPreviewFiles] = useState<FileList | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const [b, c] = await Promise.all([fetchAllBooksAdmin(), fetchCategories()]);
    setBooks(b);
    setCategories(c);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingBook(null);
    setTitle('');
    setAuthor('');
    setCategoryId(categories[0]?.id || '');
    setDescription('');
    setPrice('');
    setDiscountPrice('');
    setPages('');
    setLanguage('Bangla');
    setIsFeatured(false);
    setIsSpecialOffer(false);
    setIsRecommended(false);
    setIsPublished(true);
    setCoverFile(null);
    setPdfDriveUrl('');
    setPreviewFiles(null);
    setUploadProgress(0);
    setModalOpen(true);
  };

  const openEditModal = (book: Book) => {
    setEditingBook(book);
    setTitle(book.title);
    setAuthor(book.author);
    setCategoryId(book.categoryId);
    setDescription(book.description);
    setPrice(String(book.price));
    setDiscountPrice(book.discountPrice ? String(book.discountPrice) : '');
    setPages(String(book.pages || ''));
    setLanguage(book.language || 'Bangla');
    setIsFeatured(book.isFeatured);
    setIsSpecialOffer(book.isSpecialOffer);
    setIsRecommended(book.isRecommended);
    setIsPublished(book.isPublished);
    setCoverFile(null);
    setPdfDriveUrl(book.pdfDriveFileId ? `https://drive.google.com/file/d/${book.pdfDriveFileId}/view` : '');
    setPreviewFiles(null);
    setUploadProgress(0);
    setModalOpen(true);
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    const driveFileId = extractGoogleDriveFileId(pdfDriveUrl);
    if (!editingBook && !driveFileId) {
      toast.error('Please add a valid Google Drive PDF share link.');
      return;
    }
    if (pdfDriveUrl.trim() && !driveFileId) {
      toast.error('That does not look like a valid Google Drive file link.');
      return;
    }

    setSaving(true);
    try {
      const selectedCat = categories.find((c) => c.id === categoryId);
      let coverUrl = editingBook?.coverUrl || '';
      let pdfStoragePath = editingBook?.pdfStoragePath || '';
      let pdfDriveFileId = editingBook?.pdfDriveFileId || '';
      let fileSize = editingBook?.fileSize || '';
      let previewImages = editingBook?.previewImages || [];

      const imageCount = (coverFile ? 1 : 0) + (previewFiles ? Math.min(4, previewFiles.length) : 0);
      let completedImages = 0;
      const uploadImage = async (file: File) => {
        const url = await uploadBookImage(file, (percent) => {
          if (imageCount > 0) {
            setUploadProgress(Math.round(((completedImages + percent / 100) / imageCount) * 100));
          }
        });
        completedImages += 1;
        if (imageCount > 0) setUploadProgress(Math.round((completedImages / imageCount) * 100));
        return url;
      };

      if (coverFile) {
        coverUrl = await uploadImage(coverFile);
      }

      if (driveFileId) {
        pdfDriveFileId = driveFileId;
        // New Drive-hosted books no longer depend on Firebase Storage.
        pdfStoragePath = '';
      }

      if (previewFiles && previewFiles.length > 0) {
        const uploadedPreviews: string[] = [];
        for (let i = 0; i < Math.min(4, previewFiles.length); i++) {
          const f = previewFiles[i];
          uploadedPreviews.push(await uploadImage(f));
        }
        previewImages = uploadedPreviews;
      }

      const payload: Omit<Book, 'id'> = {
        title: title.trim(),
        slug: generateSlug(title),
        author: author.trim(),
        categoryId: selectedCat?.id || 'general',
        categoryName: selectedCat?.name || 'General',
        description: description.trim(),
        price: Number(price) || 0,
        discountPrice: discountPrice ? Number(discountPrice) : null,
        coverUrl,
        previewImages,
        pdfStoragePath,
        pdfDriveFileId,
        fileFormat: 'PDF',
        fileSize,
        pages: Number(pages) || 0,
        language,
        isFeatured,
        isSpecialOffer,
        isRecommended,
        isPublished,
        salesCount: editingBook?.salesCount || 0,
        downloadCount: editingBook?.downloadCount || 0,
        ratingAverage: editingBook?.ratingAverage || 5,
        ratingCount: editingBook?.ratingCount || 0
      };

      if (editingBook) {
        await updateBook(editingBook.id, payload);
        toast.success('Book updated!');
      } else {
        await createBook(payload);
        toast.success('New PDF book published!');
      }

      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save book.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (book: Book) => {
    await updateBook(book.id, { isPublished: !book.isPublished });
    toast.success(book.isPublished ? 'Book unpublished' : 'Book published');
    loadData();
  };

  const handleDelete = async (book: Book) => {
    if (!window.confirm(`Delete "${book.title}" permanently?`)) return;
    await deleteBook(book.id);
    toast.success('Book deleted');
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Books & Private PDF Vault</h1>
          <p className="text-xs text-slate-500">
            PDF files are hosted in your Google Drive; add a share link when creating a book
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold inline-flex items-center gap-2 shadow"
        >
          <Plus className="w-4 h-4" /> Upload New PDF Book
        </button>
      </div>

      {/* Books Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-500 uppercase">
                <th className="py-3 px-4">Book</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Price</th>
                <th className="py-3 px-4">Sales / Downloads</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading catalog...
                  </td>
                </tr>
              ) : books.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No books yet. Click "Upload New PDF Book" to add your first title.
                  </td>
                </tr>
              ) : (
                books.map((book) => (
                  <tr key={book.id}>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-14 shrink-0 rounded overflow-hidden">
                          <BookCover source={book.coverUrl} title={book.title} width={96} />
                        </div>
                        <div>
                          <Link to={bookPath(book.id)} className="font-bold text-sm hover:underline">{book.title}</Link>
                          <div className="text-slate-500">
                            {book.author} • {book.fileSize || 'PDF'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">{book.categoryName}</td>
                    <td className="py-3.5 px-4 font-bold">
                      {book.discountPrice ? (
                        <div>
                          <span className="text-emerald-600">{formatPrice(book.discountPrice)}</span>{' '}
                          <span className="line-through text-slate-400 font-normal">
                            {formatPrice(book.price)}
                          </span>
                        </div>
                      ) : (
                        formatPrice(book.price)
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {book.salesCount || 0} sold • {book.downloadCount || 0} downloads
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full font-bold ${
                          book.isPublished
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {book.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleTogglePublish(book)}
                        title="Toggle Publish"
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {book.isPublished ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => openEditModal(book)}
                        title="Edit Book"
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-teal-600"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(book)}
                        title="Delete Book"
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Book Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl p-6 sm:p-8 space-y-5 my-8">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold">
                {editingBook ? 'Edit PDF Book' : 'Upload New PDF Book'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    Book Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    Author *
                  </label>
                  <input
                    type="text"
                    required
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    Regular Price (BDT) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    Discount Price (Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    Pages
                  </label>
                  <input
                    type="number"
                    value={pages}
                    onChange={(e) => setPages(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    Language
                  </label>
                  <input
                    type="text"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
                />
              </div>

              {/* File Uploads */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Cover Image (JPG/PNG)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                    className="text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-teal-600 mb-1.5">
                    Google Drive PDF Share Link {editingBook ? '(Replace Optional)' : '*'}
                  </label>
                  <input
                    type="url"
                    value={pdfDriveUrl}
                    onChange={(e) => setPdfDriveUrl(e.target.value)}
                    placeholder="https://drive.google.com/file/d/FILE_ID/view"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 outline-none text-sm"
                  />
                  <p className="mt-2 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                    Upload the PDF to your Google Drive, set General access to “Anyone with the link – Viewer”, then paste its share link. Anyone who gets that link may be able to share it onward.
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                    Sample Preview Images (Optional, up to 4)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => setPreviewFiles(e.target.files)}
                    className="text-xs"
                  />
                </div>
              </div>

              {/* Visibility Toggles */}
              <div className="flex flex-wrap gap-4 text-xs font-semibold">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                  />
                  Published
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  Featured (book-flag mode)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isSpecialOffer}
                    onChange={(e) => setIsSpecialOffer(e.target.checked)}
                  />
                  Special Offer
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isRecommended}
                    onChange={(e) => setIsRecommended(e.target.checked)}
                  />
                  Recommended
                </label>
              </div>

              {saving && uploadProgress > 0 && (
                <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${uploadProgress}%` }}
                    className="bg-teal-600 h-full transition-all"
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold inline-flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  {saving ? `Uploading (${uploadProgress}%)...` : 'Save Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
