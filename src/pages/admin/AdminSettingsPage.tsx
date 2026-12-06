import React, { useEffect, useState } from 'react';
import { Save, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSettings } from '../../contexts/SettingsContext';
import { saveSiteSettings, grantOrRevokeAdmin } from '../../services/settingsService';

export const AdminSettingsPage: React.FC = () => {
  const { settings } = useSettings();
  const [form, setForm] = useState(settings);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSiteSettings(form);
      toast.success('System settings updated!');
    } catch {
      toast.error('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleGrantAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminEmail.trim()) return;
    try {
      await grantOrRevokeAdmin(newAdminEmail.trim(), true);
      toast.success(`Granted Admin privileges to ${newAdminEmail}`);
      setNewAdminEmail('');
    } catch (err: any) {
      toast.error(err.message || 'Could not assign admin role.');
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold">System Settings</h1>
        <p className="text-xs text-slate-500">
          Configure download limits, promo codes, SEO metadata, email SMTP, maintenance mode & admin access
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6 text-sm">
        {/* Store Rules & Promo */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-base">Download Limits, Promo Code & Maintenance</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Max Downloads Per Book
              </label>
              <input
                type="number"
                min={1}
                value={form.maxDownloadsPerBook}
                onChange={(e) =>
                  setForm({ ...form, maxDownloadsPerBook: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Active Promo Code
              </label>
              <input
                type="text"
                value={form.promoCode}
                onChange={(e) => setForm({ ...form, promoCode: e.target.value.toUpperCase() })}
                placeholder="e.g. STUDENT20"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 uppercase font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Promo Discount (%)
              </label>
              <input
                type="number"
                min={0}
                max={90}
                value={form.promoDiscountPercent}
                onChange={(e) =>
                  setForm({ ...form, promoDiscountPercent: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-2 text-xs font-bold text-rose-600 cursor-pointer">
            <input
              type="checkbox"
              checked={form.maintenanceMode}
              onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
            />
            Enable Storefront Maintenance Mode (Admins can still access /admin)
          </label>
        </div>

        {/* SEO & Support */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-base">SEO & Support Contact</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                SEO Page Title
              </label>
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Support Email
              </label>
              <input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Support Phone
              </label>
              <input
                type="text"
                value={form.supportPhone}
                onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Optional Email SMTP */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-base">Transactional Email SMTP (Optional)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              value={form.smtpHost || ''}
              onChange={(e) => setForm({ ...form, smtpHost: e.target.value })}
              placeholder="SMTP Host (e.g. smtp.gmail.com)"
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
            />
            <input
              type="number"
              value={form.smtpPort || 587}
              onChange={(e) => setForm({ ...form, smtpPort: Number(e.target.value) })}
              placeholder="Port (587)"
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
            />
            <input
              type="email"
              value={form.smtpUser || ''}
              onChange={(e) => setForm({ ...form, smtpUser: e.target.value })}
              placeholder="SMTP Username / Email"
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
            />
            <input
              type="password"
              value={form.smtpPass || ''}
              onChange={(e) => setForm({ ...form, smtpPass: e.target.value })}
              placeholder="SMTP App Password"
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs inline-flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save System Settings'}
        </button>
      </form>

      {/* Grant Admin Privileges */}
      <form
        onSubmit={handleGrantAdmin}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3"
      >
        <h2 className="font-bold text-base">Assign Backend Admin Role</h2>
        <p className="text-xs text-slate-500">
          Target user must already have a registered account on T7 Library.
        </p>
        <div className="flex gap-3">
          <input
            type="email"
            required
            value={newAdminEmail}
            onChange={(e) => setNewAdminEmail(e.target.value)}
            placeholder="staff@example.com"
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold inline-flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" /> Grant Admin
          </button>
        </div>
      </form>
    </div>
  );
};