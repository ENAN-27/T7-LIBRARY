import React, { useEffect, useState } from 'react';
import { Save, Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSettings } from '../../contexts/SettingsContext';
import { saveSiteCms, saveSiteSettings } from '../../services/settingsService';
import { uploadFileWithProgress } from '../../services/storageService';
import { fetchCategories, saveCategory, deleteCategory } from '../../services/bookService';
import { Category, SiteCmsContent } from '../../types';
import { generateSlug } from '../../utils/formatters';

export const AdminCmsPage: React.FC = () => {
  const { settings, cms } = useSettings();

  const [siteName, setSiteName] = useState(settings.siteName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [primaryColor, setPrimaryColor] = useState(settings.primaryColor);
  const [secondaryColor, setSecondaryColor] = useState(settings.secondaryColor);
  const [accentColor, setAccentColor] = useState(settings.accentColor);
  const [footerText, setFooterText] = useState(settings.footerText);
  const [facebookUrl, setFacebookUrl] = useState(settings.facebookUrl);
  const [youtubeUrl, setYoutubeUrl] = useState(settings.youtubeUrl);
  const [telegramUrl, setTelegramUrl] = useState(settings.telegramUrl);

  const [cmsForm, setCmsForm] = useState<SiteCmsContent>(cms);
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSiteName(settings.siteName);
    setTagline(settings.tagline);
    setPrimaryColor(settings.primaryColor);
    setSecondaryColor(settings.secondaryColor);
    setAccentColor(settings.accentColor);
    setFooterText(settings.footerText);
    setFacebookUrl(settings.facebookUrl);
    setYoutubeUrl(settings.youtubeUrl);
    setTelegramUrl(settings.telegramUrl);
  }, [settings]);

  useEffect(() => {
    setCmsForm(cms);
  }, [cms]);

  const loadCats = async () => {
    const list = await fetchCategories();
    setCategories(list);
  };

  useEffect(() => {
    loadCats();
  }, []);

  const handleAssetUpload = async (
    file: File | undefined,
    folder: string,
    onDone: (url: string) => Promise<void>
  ) => {
    if (!file) return;
    toast.loading('Uploading image...', { id: 'cms-up' });
    try {
      const res = await uploadFileWithProgress(`public/${folder}/${Date.now()}_${file.name}`, file);
      await onDone(res.downloadUrl);
      toast.success('Updated!', { id: 'cms-up' });
    } catch {
      toast.error('Upload failed', { id: 'cms-up' });
    }
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await Promise.all([
        saveSiteSettings({
          siteName,
          tagline,
          primaryColor,
          secondaryColor,
          accentColor,
          footerText,
          facebookUrl,
          youtubeUrl,
          telegramUrl
        }),
        saveSiteCms(cmsForm)
      ]);
      toast.success('Website branding & CMS content published!');
    } catch {
      toast.error('Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await saveCategory({
      name: newCatName.trim(),
      slug: generateSlug(newCatName),
      description: newCatDesc.trim(),
      order: categories.length,
      isActive: true
    });
    setNewCatName('');
    setNewCatDesc('');
    toast.success('Category added!');
    loadCats();
  };

  const handleMoveCategory = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const current = categories[index];
    const swap = categories[targetIdx];
    await Promise.all([
      saveCategory({ id: current.id, order: targetIdx }),
      saveCategory({ id: swap.id, order: index })
    ]);
    loadCats();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold">Website Branding, Categories & Content CMS</h1>
        <p className="text-xs text-slate-500">
          Customize logo, favicon, colors, homepage sections, categories, and legal pages without editing code
        </p>
      </div>

      {/* Category Manager */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="font-bold text-base">Book Categories Manager</h2>

        <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Category Name (e.g. BCS Preparation)"
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm outline-none"
          />
          <input
            type="text"
            value={newCatDesc}
            onChange={(e) => setNewCatDesc(e.target.value)}
            placeholder="Short subtitle (optional)"
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm outline-none"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" /> Add Category
          </button>
        </form>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {categories.map((cat, idx) => (
            <div key={cat.id} className="py-2.5 flex items-center justify-between text-sm">
              <div>
                <span className="font-bold">{cat.name}</span>
                {cat.description && (
                  <span className="text-xs text-slate-400 ml-2">— {cat.description}</span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleMoveCategory(idx, -1)}
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveCategory(idx, 1)}
                  className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteCategory(cat.id);
                    loadCats();
                  }}
                  className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Branding & CMS Form */}
      <form onSubmit={handleSaveAll} className="space-y-6">
        {/* Identity & Assets */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-base">Identity, Logo, Favicon & Brand Colors</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Website Name
              </label>
              <input
                type="text"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Tagline
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold uppercase text-slate-500 mb-1">Upload Logo</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) =>
                  handleAssetUpload(e.target.files?.[0], 'branding', (url) =>
                    saveSiteSettings({ logoUrl: url })
                  )
                }
              />
            </div>
            <div>
              <label className="block font-bold uppercase text-slate-500 mb-1">Upload Favicon</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) =>
                  handleAssetUpload(e.target.files?.[0], 'branding', (url) =>
                    saveSiteSettings({ faviconUrl: url })
                  )
                }
              />
            </div>
            <div>
              <label className="block font-bold uppercase text-slate-500 mb-1">
                Upload Hero Banner
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) =>
                  handleAssetUpload(e.target.files?.[0], 'banners', (url) =>
                    saveSiteCms({ heroBannerUrl: url })
                  )
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold uppercase text-slate-500 mb-1">Primary Color</label>
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-full h-10 rounded cursor-pointer"
              />
            </div>
            <div>
              <label className="block font-bold uppercase text-slate-500 mb-1">Secondary Color</label>
              <input
                type="color"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="w-full h-10 rounded cursor-pointer"
              />
            </div>
            <div>
              <label className="block font-bold uppercase text-slate-500 mb-1">Accent Color</label>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-full h-10 rounded cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Homepage Hero & Section Visibility */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 text-sm">
          <h2 className="font-bold text-base">Homepage Hero & Section Toggles</h2>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
              Top Announcement Banner
            </label>
            <input
              type="text"
              value={cmsForm.promoBannerText}
              onChange={(e) => setCmsForm({ ...cmsForm, promoBannerText: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
              Hero Headline
            </label>
            <input
              type="text"
              value={cmsForm.heroTitle}
              onChange={(e) => setCmsForm({ ...cmsForm, heroTitle: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
              Hero Description
            </label>
            <textarea
              rows={2}
              value={cmsForm.heroSubtitle}
              onChange={(e) => setCmsForm({ ...cmsForm, heroSubtitle: e.target.value })}
              className="w-full p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-semibold pt-2">
            {(
              [
                ['showCategories', 'Categories Grid'],
                ['showFeatured', 'Featured Books'],
                ['showBestsellers', 'Bestsellers'],
                ['showSpecialOffers', 'Special Offers'],
                ['showRecent', 'Recently Added'],
                ['showRecommended', 'Recommended'],
                ['showReviews', 'Customer Reviews'],
                ['showNewsletter', 'Newsletter Box']
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cmsForm[key]}
                  onChange={(e) => setCmsForm({ ...cmsForm, [key]: e.target.checked })}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        {/* Footer & Pages */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 text-sm">
          <h2 className="font-bold text-base">Footer, Social Links & Static Pages (HTML)</h2>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
              Footer Description
            </label>
            <input
              type="text"
              value={footerText}
              onChange={(e) => setFooterText(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="url"
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              placeholder="Facebook URL"
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
            />
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="YouTube URL"
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
            />
            <input
              type="url"
              value={telegramUrl}
              onChange={(e) => setTelegramUrl(e.target.value)}
              placeholder="Telegram URL"
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
            />
          </div>

          {(
            [
              ['aboutUsHtml', 'About Us Page Content'],
              ['contactUsHtml', 'Contact Us Page Content'],
              ['faqHtml', 'FAQ Page Content'],
              ['termsHtml', 'Terms & Conditions Content'],
              ['privacyHtml', 'Privacy Policy Content']
            ] as const
          ).map(([field, label]) => (
            <div key={field}>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">{label}</label>
              <textarea
                rows={3}
                value={cmsForm[field]}
                onChange={(e) => setCmsForm({ ...cmsForm, [field]: e.target.value })}
                className="w-full p-3 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono text-xs"
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-8 py-3.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm inline-flex items-center gap-2 shadow-lg"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Publishing Changes...' : 'Save All Website & CMS Settings'}
        </button>
      </form>
    </div>
  );
};